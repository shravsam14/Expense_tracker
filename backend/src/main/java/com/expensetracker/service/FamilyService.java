package com.expensetracker.service;

import com.expensetracker.dto.AcceptInvitationRequest;
import com.expensetracker.dto.FamilyDetailResponse;
import com.expensetracker.dto.FamilyDetailResponse.FamilySharedSummary;
import com.expensetracker.dto.FamilyDetailResponse.MemberSpending;
import com.expensetracker.dto.FamilyDetailResponse.PersonalSummary;
import com.expensetracker.dto.FamilyDetailResponse.SharedBudgetItem;
import com.expensetracker.dto.FamilyDetailResponse.SharedExpenseItem;
import com.expensetracker.dto.FamilyInvitationResponse;
import com.expensetracker.dto.FamilyInviteRequest;
import com.expensetracker.dto.FamilyMemberResponse;
import com.expensetracker.dto.FamilyRequest;
import com.expensetracker.dto.FamilySummaryResponse;
import com.expensetracker.entity.Budget;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.Family;
import com.expensetracker.entity.FamilyInvitation;
import com.expensetracker.entity.FamilyMember;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.Notification;
import com.expensetracker.entity.User;
import com.expensetracker.entity.UserProfile;
import com.expensetracker.exception.DuplicateResourceException;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.FamilyInvitationRepository;
import com.expensetracker.repository.FamilyMemberRepository;
import com.expensetracker.repository.FamilyRepository;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.NotificationRepository;
import com.expensetracker.repository.UserProfileRepository;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.service.SettingsService.ProfilePhotoPayload;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Manages family groups, role-based membership, secure expiring invitations, and private/shared financial views.
 */
@Service
@RequiredArgsConstructor
public class FamilyService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int INVITATION_TTL_DAYS = 7;
    private static final String INVITE_DEDUP_PREFIX = "FAMILY_INVITE:";

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FamilyInvitationRepository familyInvitationRepository;
    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;
    private final BudgetRepository budgetRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final NotificationRepository notificationRepository;
    private final SettingsService settingsService;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public FamilySummaryResponse createFamily(String userEmail, FamilyRequest request) {
        User owner = ledgerSupport.requireUserByEmail(userEmail);

        Family family = familyRepository.save(Family.builder()
                .familyName(request.getFamilyName().trim())
                .createdBy(owner)
                .build());

        familyMemberRepository.save(FamilyMember.builder()
                .family(family)
                .user(owner)
                .role("OWNER")
                .invitationStatus("ACTIVE")
                .build());

        return FamilySummaryResponse.builder()
                .id(family.getId())
                .familyName(family.getFamilyName())
                .myRole("OWNER")
                .memberCount(1)
                .createdAt(family.getCreatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public List<FamilySummaryResponse> listMyFamilies(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        List<FamilyMember> memberships = familyMemberRepository
                .findByUserIdAndInvitationStatusOrderByJoinedAtDesc(user.getId(), "ACTIVE");

        return memberships.stream()
                .map(membership -> {
                    Family family = membership.getFamily();
                    int count = familyMemberRepository
                            .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(family.getId(), "ACTIVE")
                            .size();
                    return FamilySummaryResponse.builder()
                            .id(family.getId())
                            .familyName(family.getFamilyName())
                            .myRole(membership.getRole())
                            .memberCount(count)
                            .createdAt(family.getCreatedAt())
                            .build();
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public FamilyDetailResponse getFamilyDetail(String userEmail, Long familyId) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember myMembership = requireActiveMembership(familyId, user.getId());
        Family family = myMembership.getFamily();

        List<FamilyMember> activeMembers = familyMemberRepository
                .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(familyId, "ACTIVE");

        List<Long> memberUserIds = activeMembers.stream()
                .map(m -> m.getUser().getId())
                .toList();

        boolean isManager = isManagerRole(myMembership.getRole());
        List<FamilyInvitationResponse> pendingInvitations = isManager
                ? familyInvitationRepository.findByFamilyIdAndStatusOrderByCreatedAtDesc(familyId, "PENDING")
                        .stream()
                        .filter(inv -> inv.getExpiresAt().isAfter(Instant.now()))
                        .map(inv -> toInvitationResponse(inv, null))
                        .toList()
                : List.of();

        // Personal summary belongs strictly to the authenticated user
        BigDecimal personalExpenses = expenseRepository.sumAmountByUserId(user.getId());
        BigDecimal personalIncome = incomeRepository.sumAmountByUserId(user.getId());

        // Family shared summary includes ONLY transactions/budgets explicitly marked shared=true
        List<Expense> sharedExpenses = memberUserIds.isEmpty()
                ? List.of()
                : expenseRepository.findByUserIdInAndSharedTrueOrderByTransactionDateDescIdDesc(memberUserIds);

        List<Budget> sharedBudgets = memberUserIds.isEmpty()
                ? List.of()
                : budgetRepository.findByUserIdInAndSharedTrueOrderByStartDateDescIdDesc(memberUserIds);

        BigDecimal combinedSharedExpenses = sharedExpenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<Long, List<Expense>> sharedByUser = sharedExpenses.stream()
                .collect(Collectors.groupingBy(e -> e.getUser().getId()));

        List<MemberSpending> memberSpending = activeMembers.stream()
                .map(member -> {
                    List<Expense> list = sharedByUser.getOrDefault(member.getUser().getId(), List.of());
                    BigDecimal sum = list.stream().map(Expense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                    return MemberSpending.builder()
                            .userId(member.getUser().getId())
                            .memberName(member.getUser().getFullName())
                            .sharedSpent(sum)
                            .transactionCount(list.size())
                            .build();
                })
                .toList();

        List<SharedExpenseItem> sharedExpenseItems = sharedExpenses.stream()
                .map(e -> SharedExpenseItem.builder()
                        .id(e.getId())
                        .ownerUserId(e.getUser().getId())
                        .ownerName(e.getUser().getFullName())
                        .amount(e.getAmount())
                        .category(e.getCategory())
                        .description(e.getDescription())
                        .transactionDate(e.getTransactionDate())
                        .paymentMethod(e.getPaymentMethod())
                        .mine(e.getUser().getId().equals(user.getId()))
                        .build())
                .toList();

        List<SharedBudgetItem> sharedBudgetItems = sharedBudgets.stream()
                .map(b -> {
                    BigDecimal spent = sharedExpenses.stream()
                            .filter(e -> !e.getTransactionDate().isBefore(b.getStartDate())
                                    && !e.getTransactionDate().isAfter(b.getEndDate())
                                    && (b.getCategory() == null || b.getCategory().equalsIgnoreCase(e.getCategory())))
                            .map(Expense::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return SharedBudgetItem.builder()
                            .id(b.getId())
                            .ownerName(b.getUser().getFullName())
                            .name(b.getName())
                            .amountLimit(b.getAmountLimit())
                            .sharedSpent(spent)
                            .period(b.getPeriod())
                            .category(b.getCategory())
                            .startDate(b.getStartDate())
                            .endDate(b.getEndDate())
                            .build();
                })
                .toList();

        return FamilyDetailResponse.builder()
                .id(family.getId())
                .familyName(family.getFamilyName())
                .myRole(myMembership.getRole())
                .createdAt(family.getCreatedAt())
                .members(toMemberResponses(activeMembers))
                .pendingInvitations(pendingInvitations)
                .personalSummary(PersonalSummary.builder()
                        .totalPersonalExpenses(personalExpenses)
                        .totalPersonalIncome(personalIncome)
                        .build())
                .familySharedSummary(FamilySharedSummary.builder()
                        .combinedSharedExpenses(combinedSharedExpenses)
                        .sharedExpensesCount(sharedExpenseItems.size())
                        .sharedBudgetsCount(sharedBudgetItems.size())
                        .memberSpending(memberSpending)
                        .sharedExpenses(sharedExpenseItems)
                        .sharedBudgets(sharedBudgetItems)
                        .build())
                .build();
    }

    @Transactional
    public FamilySummaryResponse updateFamily(String userEmail, Long familyId, FamilyRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember membership = requireActiveMembership(familyId, user.getId());
        if (!isManagerRole(membership.getRole())) {
            throw new AccessDeniedException("Only family owners or admins can update family details.");
        }

        Family family = membership.getFamily();
        family.setFamilyName(request.getFamilyName().trim());
        Family saved = familyRepository.save(family);
        int count = familyMemberRepository
                .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(familyId, "ACTIVE").size();

        return FamilySummaryResponse.builder()
                .id(saved.getId())
                .familyName(saved.getFamilyName())
                .myRole(membership.getRole())
                .memberCount(count)
                .createdAt(saved.getCreatedAt())
                .build();
    }

    @Transactional
    public FamilyInvitationResponse inviteMember(String userEmail, Long familyId, FamilyInviteRequest request) {
        User inviter = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember membership = requireActiveMembership(familyId, inviter.getId());
        if (!isManagerRole(membership.getRole())) {
            throw new AccessDeniedException("Only family owners or admins can invite members.");
        }

        String normalizedEmail = request.getInvitedEmail().trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail.equalsIgnoreCase(inviter.getEmail())) {
            throw new InvalidInputException("You are already a member of this family.");
        }

        String role = LedgerConstants.normalizeAllowedValue(request.getRole(), LedgerConstants.FAMILY_INVITE_ROLES)
                .orElseThrow(() -> new InvalidInputException(
                        "Invalid invitation role.",
                        Map.of("role", "Invited role must be ADMIN or MEMBER.")));

        boolean alreadyMember = familyMemberRepository
                .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(familyId, "ACTIVE")
                .stream()
                .anyMatch(m -> m.getUser().getEmail().equalsIgnoreCase(normalizedEmail));
        if (alreadyMember) {
            throw new DuplicateResourceException("This user is already an active member of the family.");
        }

        if (familyInvitationRepository.existsByFamilyIdAndInvitedEmailIgnoreCaseAndStatus(
                familyId, normalizedEmail, "PENDING")) {
            throw new DuplicateResourceException("A pending invitation already exists for this email.");
        }

        String rawToken = generateRawToken();
        String tokenHash = hashToken(rawToken);

        FamilyInvitation invitation = familyInvitationRepository.save(FamilyInvitation.builder()
                .family(membership.getFamily())
                .invitedEmail(normalizedEmail)
                .invitedBy(inviter)
                .role(role)
                .invitationTokenHash(tokenHash)
                .expiresAt(Instant.now().plus(INVITATION_TTL_DAYS, ChronoUnit.DAYS))
                .status("PENDING")
                .build());

        userRepository.findByEmailIgnoreCase(normalizedEmail)
                .ifPresent(recipient -> createInvitationNotification(recipient, invitation));

        return toInvitationResponse(invitation, rawToken);
    }

    @Transactional(readOnly = true)
    public List<FamilyInvitationResponse> listMyPendingInvitations(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Instant now = Instant.now();
        return familyInvitationRepository
                .findByInvitedEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(user.getEmail(), "PENDING")
                .stream()
                .filter(inv -> inv.getExpiresAt().isAfter(now))
                .map(inv -> toInvitationResponse(inv, null))
                .toList();
    }

    @Transactional
    public FamilySummaryResponse acceptInvitation(String userEmail, AcceptInvitationRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        FamilyInvitation invitation;
        String rawToken = ledgerSupport.trimToNull(request.getToken());
        if (rawToken != null) {
            String hash = hashToken(rawToken);
            invitation = familyInvitationRepository.findByInvitationTokenHash(hash)
                    .orElseThrow(() -> new ResourceNotFoundException("Invitation token is invalid."));
        } else if (request.getInvitationId() != null) {
            invitation = familyInvitationRepository.findById(request.getInvitationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));
        } else {
            throw new InvalidInputException("Either invitationId or token is required.");
        }

        if (!invitation.getInvitedEmail().equalsIgnoreCase(user.getEmail())) {
            throw new AccessDeniedException("This invitation was issued for a different email address.");
        }
        if (!"PENDING".equals(invitation.getStatus())) {
            throw new InvalidInputException("This invitation is no longer pending.");
        }
        if (invitation.getExpiresAt().isBefore(Instant.now())) {
            invitation.setStatus("EXPIRED");
            familyInvitationRepository.save(invitation);
            throw new InvalidInputException("This invitation has expired.");
        }

        Family family = invitation.getFamily();
        FamilyMember member = familyMemberRepository.findByFamilyIdAndUserId(family.getId(), user.getId())
                .orElseGet(() -> FamilyMember.builder().family(family).user(user).build());
        member.setRole(invitation.getRole());
        member.setInvitationStatus("ACTIVE");
        familyMemberRepository.save(member);

        invitation.setStatus("ACCEPTED");
        familyInvitationRepository.save(invitation);

        markInvitationNotificationHandled(
                user,
                invitation,
                "FAMILY_INVITATION_ACCEPTED",
                "Invitation Accepted: " + family.getFamilyName(),
                String.format("You joined \"%s\" as %s (invited by %s).",
                        family.getFamilyName(), member.getRole(), invitation.getInvitedBy().getFullName())
        );

        notifyInviterOfAcceptance(invitation, user, family);

        int count = familyMemberRepository
                .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(family.getId(), "ACTIVE").size();

        return FamilySummaryResponse.builder()
                .id(family.getId())
                .familyName(family.getFamilyName())
                .myRole(member.getRole())
                .memberCount(count)
                .createdAt(family.getCreatedAt())
                .build();
    }

    @Transactional
    public void rejectInvitation(String userEmail, Long invitationId) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        FamilyInvitation invitation = familyInvitationRepository.findById(invitationId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));

        if (!invitation.getInvitedEmail().equalsIgnoreCase(user.getEmail())) {
            throw new AccessDeniedException("This invitation was issued for a different email address.");
        }
        if (!"PENDING".equals(invitation.getStatus())) {
            throw new InvalidInputException("This invitation is no longer pending.");
        }
        if (invitation.getExpiresAt().isBefore(Instant.now())) {
            invitation.setStatus("EXPIRED");
            familyInvitationRepository.save(invitation);
            markInvitationNotificationHandled(
                    user,
                    invitation,
                    "FAMILY_INVITATION_EXPIRED",
                    "Invitation Expired: " + invitation.getFamily().getFamilyName(),
                    "This family invitation has expired."
            );
            throw new InvalidInputException("This invitation has expired.");
        }

        invitation.setStatus("REJECTED");
        familyInvitationRepository.save(invitation);

        markInvitationNotificationHandled(
                user,
                invitation,
                "FAMILY_INVITATION_REJECTED",
                "Invitation Declined: " + invitation.getFamily().getFamilyName(),
                String.format("You declined %s's invitation to join \"%s\".",
                        invitation.getInvitedBy().getFullName(), invitation.getFamily().getFamilyName())
        );
    }

    @Transactional(readOnly = true)
    public List<FamilyMemberResponse> listMembers(String userEmail, Long familyId) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        requireActiveMembership(familyId, user.getId());
        List<FamilyMember> activeMembers = familyMemberRepository
                .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        return toMemberResponses(activeMembers);
    }

    @Transactional
    public FamilyMemberResponse updateMemberRole(
            String userEmail, Long familyId, Long memberId, String rawRole) {
        User requester = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember requesterMembership = requireActiveMembership(familyId, requester.getId());
        if (!"OWNER".equals(requesterMembership.getRole())) {
            throw new AccessDeniedException("Only the family owner can change member roles.");
        }

        String newRole = LedgerConstants.normalizeAllowedValue(rawRole, LedgerConstants.FAMILY_INVITE_ROLES)
                .orElseThrow(() -> new InvalidInputException(
                        "Invalid role.", Map.of("role", "Role must be ADMIN or MEMBER.")));

        FamilyMember target = familyMemberRepository.findByIdAndFamilyId(memberId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family member not found."));
        if ("OWNER".equals(target.getRole())) {
            throw new InvalidInputException("Cannot change the role of the family owner.");
        }

        target.setRole(newRole);
        UserProfile profile = userProfileRepository.findByUserId(target.getUser().getId()).orElse(null);
        return toMemberResponse(familyMemberRepository.save(target), profile);
    }

    @Transactional
    public void leaveFamily(String userEmail, Long familyId) {
        User requester = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember myMembership = requireActiveMembership(familyId, requester.getId());

        if ("OWNER".equals(myMembership.getRole())) {
            List<FamilyMember> activeMembers = familyMemberRepository
                    .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
            boolean hasOtherMembers = activeMembers.stream()
                    .anyMatch(m -> !m.getUser().getId().equals(requester.getId()));
            if (hasOtherMembers) {
                throw new InvalidInputException(
                        "As the family owner, transfer ownership to another member before leaving, or delete the family group.");
            }
            throw new InvalidInputException(
                    "You are the sole member of this family. Delete the family group instead of leaving.");
        }

        myMembership.setInvitationStatus("REMOVED");
        familyMemberRepository.save(myMembership);
    }

    @Transactional
    public FamilySummaryResponse transferOwnership(String userEmail, Long familyId, Long newOwnerMemberId) {
        User requester = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember ownerMembership = requireActiveMembership(familyId, requester.getId());
        if (!"OWNER".equals(ownerMembership.getRole())) {
            throw new AccessDeniedException("Only the family owner can transfer ownership.");
        }

        FamilyMember target = familyMemberRepository.findByIdAndFamilyId(newOwnerMemberId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Selected family member not found."));
        if (!"ACTIVE".equals(target.getInvitationStatus())) {
            throw new InvalidInputException("Ownership can only be transferred to an active family member.");
        }
        if (target.getUser().getId().equals(requester.getId()) || "OWNER".equals(target.getRole())) {
            throw new InvalidInputException("Please choose another active member to receive ownership.");
        }

        ownerMembership.setRole("ADMIN");
        target.setRole("OWNER");
        familyMemberRepository.save(ownerMembership);
        familyMemberRepository.save(target);

        Family family = ownerMembership.getFamily();
        family.setCreatedBy(target.getUser());
        familyRepository.save(family);

        saveNotificationSafe(
                target.getUser(),
                "Family Ownership Transferred: " + family.getFamilyName(),
                String.format("%s transferred ownership of \"%s\" to you.",
                        requester.getFullName(), family.getFamilyName()),
                "FAMILY_OWNERSHIP_TRANSFERRED",
                family.getId(),
                "FAMILY_OWNER:" + family.getId() + ":" + target.getUser().getId()
        );

        int count = familyMemberRepository
                .findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(familyId, "ACTIVE").size();
        return FamilySummaryResponse.builder()
                .id(family.getId())
                .familyName(family.getFamilyName())
                .myRole("ADMIN")
                .memberCount(count)
                .createdAt(family.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteFamily(String userEmail, Long familyId) {
        User requester = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember ownerMembership = requireActiveMembership(familyId, requester.getId());
        if (!"OWNER".equals(ownerMembership.getRole())) {
            throw new AccessDeniedException("Only the family owner can delete this family group.");
        }

        Family family = ownerMembership.getFamily();
        List<FamilyInvitation> pending = familyInvitationRepository
                .findByFamilyIdAndStatusOrderByCreatedAtDesc(familyId, "PENDING");
        for (FamilyInvitation inv : pending) {
            userRepository.findByEmailIgnoreCase(inv.getInvitedEmail()).ifPresent(invitedUser ->
                    markInvitationNotificationHandled(
                            invitedUser,
                            inv,
                            "FAMILY_INVITATION_CANCELLED",
                            "Family Closed: " + family.getFamilyName(),
                            String.format("The \"%s\" family workspace was removed by its owner.", family.getFamilyName())
                    ));
        }

        familyRepository.delete(family);
    }

    @Transactional(readOnly = true)
    public ProfilePhotoPayload getMemberPhoto(String userEmail, Long familyId, Long memberId) {
        User requester = ledgerSupport.requireUserByEmail(userEmail);
        requireActiveMembership(familyId, requester.getId());

        FamilyMember target = familyMemberRepository.findByIdAndFamilyId(memberId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family member not found."));
        if (!"ACTIVE".equals(target.getInvitationStatus())) {
            throw new ResourceNotFoundException("Family member not found.");
        }

        return settingsService.getProfilePhotoByUserId(target.getUser().getId());
    }

    @Transactional
    public void removeMember(String userEmail, Long familyId, Long memberId) {
        User requester = ledgerSupport.requireUserByEmail(userEmail);
        FamilyMember requesterMembership = requireActiveMembership(familyId, requester.getId());
        FamilyMember target = familyMemberRepository.findByIdAndFamilyId(memberId, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family member not found."));

        if ("OWNER".equals(target.getRole())) {
            throw new InvalidInputException("The family owner cannot be removed.");
        }

        boolean isSelf = target.getUser().getId().equals(requester.getId());
        if (!isSelf) {
            if (!isManagerRole(requesterMembership.getRole())) {
                throw new AccessDeniedException("Only family owners or admins can remove members.");
            }
            if ("ADMIN".equals(target.getRole()) && !"OWNER".equals(requesterMembership.getRole())) {
                throw new AccessDeniedException("Only the family owner can remove an admin.");
            }
        }

        target.setInvitationStatus("REMOVED");
        familyMemberRepository.save(target);
    }

    private FamilyMember requireActiveMembership(Long familyId, Long userId) {
        return familyMemberRepository.findByFamilyIdAndUserIdAndInvitationStatus(familyId, userId, "ACTIVE")
                .orElseThrow(() -> new AccessDeniedException("You do not have access to this family group."));
    }

    private boolean isManagerRole(String role) {
        return "OWNER".equals(role) || "ADMIN".equals(role);
    }

    private String generateRawToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private void createInvitationNotification(User recipient, FamilyInvitation invitation) {
        String familyName = invitation.getFamily().getFamilyName();
        String inviterName = invitation.getInvitedBy().getFullName();
        saveNotificationSafe(
                recipient,
                "Family Invitation: " + familyName,
                String.format("%s invited you to join \"%s\" as %s.", inviterName, familyName, invitation.getRole()),
                "FAMILY_INVITATION",
                invitation.getId(),
                INVITE_DEDUP_PREFIX + invitation.getId()
        );
    }

    private void notifyInviterOfAcceptance(FamilyInvitation invitation, User acceptor, Family family) {
        User inviter = invitation.getInvitedBy();
        if (inviter == null || inviter.getId().equals(acceptor.getId())) {
            return;
        }
        saveNotificationSafe(
                inviter,
                "Member Joined: " + family.getFamilyName(),
                String.format("%s accepted your invitation and joined \"%s\".",
                        acceptor.getFullName(), family.getFamilyName()),
                "FAMILY_INVITATION_JOINED",
                family.getId(),
                "FAMILY_JOINED:" + invitation.getId()
        );
    }

    private void markInvitationNotificationHandled(
            User recipient,
            FamilyInvitation invitation,
            String newType,
            String newTitle,
            String newMessage) {
        String dedupKey = INVITE_DEDUP_PREFIX + invitation.getId();
        notificationRepository.findByUserIdAndDedupKey(recipient.getId(), dedupKey)
                .ifPresent(existing -> {
                    existing.setRead(true);
                    existing.setNotificationType(newType);
                    existing.setTitle(newTitle);
                    existing.setMessage(newMessage);
                    notificationRepository.save(existing);
                });
    }

    private void saveNotificationSafe(
            User recipient,
            String title,
            String message,
            String type,
            Long relatedEntityId,
            String dedupKey) {
        if (notificationRepository.existsByUserIdAndDedupKey(recipient.getId(), dedupKey)) {
            return;
        }
        try {
            notificationRepository.save(Notification.builder()
                    .user(recipient)
                    .title(title)
                    .message(message)
                    .notificationType(type)
                    .relatedEntityId(relatedEntityId)
                    .dedupKey(dedupKey)
                    .read(false)
                    .build());
        } catch (DataIntegrityViolationException ignored) {
            // Dedup index prevents duplicates under concurrent requests
        }
    }

    private List<FamilyMemberResponse> toMemberResponses(List<FamilyMember> members) {
        if (members.isEmpty()) {
            return List.of();
        }
        List<Long> userIds = members.stream().map(m -> m.getUser().getId()).toList();
        Map<Long, UserProfile> profilesByUserId = userProfileRepository.findByUserIdIn(userIds)
                .stream()
                .collect(Collectors.toMap(p -> p.getUser().getId(), p -> p, (a, b) -> a));

        return members.stream()
                .map(m -> toMemberResponse(m, profilesByUserId.get(m.getUser().getId())))
                .toList();
    }

    private FamilyMemberResponse toMemberResponse(FamilyMember m, UserProfile profile) {
        boolean hasPhoto = profile != null
                && profile.getProfilePhotoUrl() != null
                && !profile.getProfilePhotoUrl().isBlank();
        String avatarUrl = hasPhoto
                ? "/api/family/" + m.getFamily().getId() + "/members/" + m.getId() + "/photo"
                : null;
        return FamilyMemberResponse.builder()
                .memberId(m.getId())
                .userId(m.getUser().getId())
                .fullName(m.getUser().getFullName())
                .displayName(profile != null ? profile.getDisplayName() : null)
                .email(m.getUser().getEmail())
                .avatarUrl(avatarUrl)
                .role(m.getRole())
                .invitationStatus(m.getInvitationStatus())
                .joinedAt(m.getJoinedAt())
                .build();
    }

    private FamilyInvitationResponse toInvitationResponse(FamilyInvitation inv, String rawToken) {
        return FamilyInvitationResponse.builder()
                .id(inv.getId())
                .familyId(inv.getFamily().getId())
                .familyName(inv.getFamily().getFamilyName())
                .invitedEmail(inv.getInvitedEmail())
                .invitedByName(inv.getInvitedBy().getFullName())
                .role(inv.getRole())
                .status(inv.getStatus())
                .expiresAt(inv.getExpiresAt())
                .createdAt(inv.getCreatedAt())
                .invitationToken(rawToken)
                .build();
    }
}
