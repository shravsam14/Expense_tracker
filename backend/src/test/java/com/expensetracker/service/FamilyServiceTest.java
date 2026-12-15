package com.expensetracker.service;

import com.expensetracker.dto.AcceptInvitationRequest;
import com.expensetracker.dto.FamilyDetailResponse;
import com.expensetracker.dto.FamilyInvitationResponse;
import com.expensetracker.dto.FamilyInviteRequest;
import com.expensetracker.dto.FamilyRequest;
import com.expensetracker.dto.FamilySummaryResponse;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.Family;
import com.expensetracker.entity.FamilyInvitation;
import com.expensetracker.entity.FamilyMember;
import com.expensetracker.entity.Notification;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.FamilyInvitationRepository;
import com.expensetracker.repository.FamilyMemberRepository;
import com.expensetracker.repository.FamilyRepository;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.NotificationRepository;
import com.expensetracker.repository.UserProfileRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FamilyServiceTest {

    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository memberRepository;
    @Mock private FamilyInvitationRepository invitationRepository;
    @Mock private ExpenseRepository expenseRepository;
    @Mock private IncomeRepository incomeRepository;
    @Mock private BudgetRepository budgetRepository;
    @Mock private UserRepository userRepository;
    @Mock private UserProfileRepository userProfileRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private SettingsService settingsService;

    private FamilyService familyService;
    private User owner;
    private User member;

    @BeforeEach
    void setUp() {
        familyService = new FamilyService(
                familyRepository, memberRepository, invitationRepository,
                expenseRepository, incomeRepository, budgetRepository,
                userRepository, userProfileRepository, notificationRepository,
                settingsService, new LedgerSupport(userRepository));

        owner = User.builder().id(1L).fullName("Alex Owner").email("owner@example.com").password("x").build();
        member = User.builder().id(2L).fullName("Sam Member").email("sam@example.com").password("x").build();
    }

    @Test
    void createFamilyAssignsOwnerAndInviteHashesToken() {
        FamilyRequest req = new FamilyRequest();
        req.setFamilyName("Morgan Household");

        Family savedFamily = Family.builder().id(10L).familyName("Morgan Household").createdBy(owner).build();
        when(userRepository.findByEmailIgnoreCase("owner@example.com")).thenReturn(Optional.of(owner));
        when(familyRepository.save(any(Family.class))).thenReturn(savedFamily);
        when(memberRepository.save(any(FamilyMember.class))).thenAnswer(inv -> inv.getArgument(0));

        FamilySummaryResponse created = familyService.createFamily("owner@example.com", req);
        assertThat(created.getMyRole()).isEqualTo("OWNER");
        assertThat(created.getMemberCount()).isEqualTo(1);

        // Invite member
        FamilyMember ownerMembership = FamilyMember.builder()
                .id(1L).family(savedFamily).user(owner).role("OWNER").invitationStatus("ACTIVE").build();
        when(memberRepository.findByFamilyIdAndUserIdAndInvitationStatus(10L, 1L, "ACTIVE"))
                .thenReturn(Optional.of(ownerMembership));
        when(memberRepository.findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(10L, "ACTIVE"))
                .thenReturn(List.of(ownerMembership));
        when(invitationRepository.existsByFamilyIdAndInvitedEmailIgnoreCaseAndStatus(
                10L, "sam@example.com", "PENDING")).thenReturn(false);
        when(invitationRepository.save(any(FamilyInvitation.class))).thenAnswer(inv -> {
            FamilyInvitation fi = inv.getArgument(0);
            fi.setId(99L);
            return fi;
        });
        when(userRepository.findByEmailIgnoreCase("sam@example.com")).thenReturn(Optional.of(member));
        when(notificationRepository.existsByUserIdAndDedupKey(2L, "FAMILY_INVITE:99")).thenReturn(false);

        FamilyInviteRequest inviteReq = new FamilyInviteRequest();
        inviteReq.setInvitedEmail("sam@example.com");
        inviteReq.setRole("MEMBER");

        FamilyInvitationResponse inviteResp = familyService.inviteMember("owner@example.com", 10L, inviteReq);

        ArgumentCaptor<FamilyInvitation> captor = ArgumentCaptor.forClass(FamilyInvitation.class);
        verify(invitationRepository).save(captor.capture());
        String storedHash = captor.getValue().getInvitationTokenHash();

        assertThat(inviteResp.getInvitationToken()).isNotBlank();
        assertThat(storedHash).isNotEqualTo(inviteResp.getInvitationToken());
        assertThat(storedHash).hasSize(64); // SHA-256 hex length

        ArgumentCaptor<Notification> notifCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notifCaptor.capture());
        assertThat(notifCaptor.getValue().getUser().getId()).isEqualTo(2L);
        assertThat(notifCaptor.getValue().getNotificationType()).isEqualTo("FAMILY_INVITATION");
        assertThat(notifCaptor.getValue().getRelatedEntityId()).isEqualTo(99L);
        assertThat(notifCaptor.getValue().getMessage()).contains("Alex Owner").contains("Morgan Household");
    }

    @Test
    void expiredInvitationIsRejectedAndMarkedExpired() {
        Family family = Family.builder().id(10L).familyName("Morgan Household").createdBy(owner).build();
        FamilyInvitation expired = FamilyInvitation.builder()
                .id(7L).family(family).invitedEmail("sam@example.com").invitedBy(owner)
                .role("MEMBER").invitationTokenHash("hash")
                .expiresAt(Instant.now().minus(1, ChronoUnit.HOURS))
                .status("PENDING").build();

        when(userRepository.findByEmailIgnoreCase("sam@example.com")).thenReturn(Optional.of(member));
        when(invitationRepository.findById(7L)).thenReturn(Optional.of(expired));

        AcceptInvitationRequest req = new AcceptInvitationRequest();
        req.setInvitationId(7L);

        assertThatThrownBy(() -> familyService.acceptInvitation("sam@example.com", req))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("expired");
        assertThat(expired.getStatus()).isEqualTo("EXPIRED");
    }

    @Test
    void nonMemberCannotAccessFamilyAndMemberRoleCannotInvite() {
        Family family = Family.builder().id(10L).familyName("Morgan Household").createdBy(owner).build();
        FamilyMember samMembership = FamilyMember.builder()
                .id(2L).family(family).user(member).role("MEMBER").invitationStatus("ACTIVE").build();

        when(userRepository.findByEmailIgnoreCase("sam@example.com")).thenReturn(Optional.of(member));
        when(memberRepository.findByFamilyIdAndUserIdAndInvitationStatus(99L, 2L, "ACTIVE"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> familyService.getFamilyDetail("sam@example.com", 99L))
                .isInstanceOf(AccessDeniedException.class);

        when(memberRepository.findByFamilyIdAndUserIdAndInvitationStatus(10L, 2L, "ACTIVE"))
                .thenReturn(Optional.of(samMembership));
        FamilyInviteRequest inviteReq = new FamilyInviteRequest();
        inviteReq.setInvitedEmail("third@example.com");

        assertThatThrownBy(() -> familyService.inviteMember("sam@example.com", 10L, inviteReq))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void familyDetailExposesOnlySharedExpensesAndKeepsPersonalSummarySeparate() {
        Family family = Family.builder().id(10L).familyName("Morgan Household").createdBy(owner).build();
        FamilyMember ownerMembership = FamilyMember.builder()
                .id(1L).family(family).user(owner).role("OWNER").invitationStatus("ACTIVE").build();
        FamilyMember samMembership = FamilyMember.builder()
                .id(2L).family(family).user(member).role("MEMBER").invitationStatus("ACTIVE").build();

        Expense sharedSam = Expense.builder()
                .id(50L).user(member).amount(new BigDecimal("400.00"))
                .category("Groceries").description("Shared milk & bread")
                .transactionDate(LocalDate.of(2026, 12, 4)).paymentMethod("UPI").shared(true).build();

        when(userRepository.findByEmailIgnoreCase("owner@example.com")).thenReturn(Optional.of(owner));
        when(memberRepository.findByFamilyIdAndUserIdAndInvitationStatus(10L, 1L, "ACTIVE"))
                .thenReturn(Optional.of(ownerMembership));
        when(memberRepository.findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(10L, "ACTIVE"))
                .thenReturn(List.of(ownerMembership, samMembership));
        when(invitationRepository.findByFamilyIdAndStatusOrderByCreatedAtDesc(10L, "PENDING"))
                .thenReturn(List.of());
        when(expenseRepository.sumAmountByUserId(1L)).thenReturn(new BigDecimal("1200.00"));
        when(incomeRepository.sumAmountByUserId(1L)).thenReturn(new BigDecimal("5000.00"));
        when(expenseRepository.findByUserIdInAndSharedTrueOrderByTransactionDateDescIdDesc(List.of(1L, 2L)))
                .thenReturn(List.of(sharedSam));
        when(budgetRepository.findByUserIdInAndSharedTrueOrderByStartDateDescIdDesc(List.of(1L, 2L)))
                .thenReturn(List.of());
        when(userProfileRepository.findByUserIdIn(List.of(1L, 2L))).thenReturn(List.of());

        FamilyDetailResponse detail = familyService.getFamilyDetail("owner@example.com", 10L);

        assertThat(detail.getPersonalSummary().getTotalPersonalExpenses()).isEqualByComparingTo("1200.00");
        assertThat(detail.getFamilySharedSummary().getCombinedSharedExpenses()).isEqualByComparingTo("400.00");
        assertThat(detail.getFamilySharedSummary().getSharedExpenses()).hasSize(1);
        assertThat(detail.getFamilySharedSummary().getSharedExpenses().get(0).isMine()).isFalse();
    }

    @Test
    void acceptAndRejectInvitationUpdateNotificationStatusAndProtectUnauthorizedUsers() {
        Family family = Family.builder().id(10L).familyName("Morgan Household").createdBy(owner).build();
        FamilyInvitation invite = FamilyInvitation.builder()
                .id(55L).family(family).invitedEmail("sam@example.com").invitedBy(owner)
                .role("MEMBER").invitationTokenHash("hash")
                .expiresAt(Instant.now().plus(2, ChronoUnit.DAYS))
                .status("PENDING").build();
        Notification inviteNotif = Notification.builder()
                .id(300L).user(member).title("Family Invitation: Morgan Household")
                .message("Alex Owner invited you").notificationType("FAMILY_INVITATION")
                .relatedEntityId(55L).dedupKey("FAMILY_INVITE:55").read(false).build();

        when(userRepository.findByEmailIgnoreCase("owner@example.com")).thenReturn(Optional.of(owner));
        when(invitationRepository.findById(55L)).thenReturn(Optional.of(invite));
        assertThatThrownBy(() -> familyService.rejectInvitation("owner@example.com", 55L))
                .isInstanceOf(AccessDeniedException.class);

        when(userRepository.findByEmailIgnoreCase("sam@example.com")).thenReturn(Optional.of(member));
        when(notificationRepository.findByUserIdAndDedupKey(2L, "FAMILY_INVITE:55"))
                .thenReturn(Optional.of(inviteNotif));

        familyService.rejectInvitation("sam@example.com", 55L);
        assertThat(invite.getStatus()).isEqualTo("REJECTED");
        assertThat(inviteNotif.isRead()).isTrue();
        assertThat(inviteNotif.getNotificationType()).isEqualTo("FAMILY_INVITATION_REJECTED");

        // Now verify acceptance flow updates notification + activates member
        invite.setStatus("PENDING");
        inviteNotif.setRead(false);
        inviteNotif.setNotificationType("FAMILY_INVITATION");

        FamilyMember ownerMembership = FamilyMember.builder()
                .id(1L).family(family).user(owner).role("OWNER").invitationStatus("ACTIVE").build();
        when(memberRepository.findByFamilyIdAndUserId(10L, 2L)).thenReturn(Optional.empty());
        when(memberRepository.save(any(FamilyMember.class))).thenAnswer(inv -> inv.getArgument(0));
        when(memberRepository.findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(10L, "ACTIVE"))
                .thenReturn(List.of(ownerMembership));

        AcceptInvitationRequest acceptReq = new AcceptInvitationRequest();
        acceptReq.setInvitationId(55L);
        FamilySummaryResponse joined = familyService.acceptInvitation("sam@example.com", acceptReq);

        assertThat(joined.getMyRole()).isEqualTo("MEMBER");
        assertThat(invite.getStatus()).isEqualTo("ACCEPTED");
        assertThat(inviteNotif.isRead()).isTrue();
        assertThat(inviteNotif.getNotificationType()).isEqualTo("FAMILY_INVITATION_ACCEPTED");
    }

    @Test
    void nonOwnerCanLeaveFamilyWhileOwnerMustTransferOwnershipFirst() {
        Family family = Family.builder().id(10L).familyName("Morgan Household").createdBy(owner).build();
        FamilyMember ownerMembership = FamilyMember.builder()
                .id(1L).family(family).user(owner).role("OWNER").invitationStatus("ACTIVE").build();
        FamilyMember samMembership = FamilyMember.builder()
                .id(2L).family(family).user(member).role("MEMBER").invitationStatus("ACTIVE").build();

        when(userRepository.findByEmailIgnoreCase("owner@example.com")).thenReturn(Optional.of(owner));
        when(memberRepository.findByFamilyIdAndUserIdAndInvitationStatus(10L, 1L, "ACTIVE"))
                .thenReturn(Optional.of(ownerMembership));
        when(memberRepository.findByFamilyIdAndInvitationStatusOrderByJoinedAtAsc(10L, "ACTIVE"))
                .thenReturn(List.of(ownerMembership, samMembership));

        assertThatThrownBy(() -> familyService.leaveFamily("owner@example.com", 10L))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("transfer ownership");

        when(memberRepository.findByIdAndFamilyId(2L, 10L)).thenReturn(Optional.of(samMembership));
        FamilySummaryResponse afterTransfer = familyService.transferOwnership("owner@example.com", 10L, 2L);
        assertThat(afterTransfer.getMyRole()).isEqualTo("ADMIN");
        assertThat(samMembership.getRole()).isEqualTo("OWNER");
        assertThat(ownerMembership.getRole()).isEqualTo("ADMIN");

        familyService.leaveFamily("owner@example.com", 10L);
        assertThat(ownerMembership.getInvitationStatus()).isEqualTo("REMOVED");
    }
}
