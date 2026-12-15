package com.expensetracker.service;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.BudgetResponse;
import com.expensetracker.dto.NotificationListResponse;
import com.expensetracker.dto.NotificationPreferencesDto;
import com.expensetracker.dto.NotificationResponse;
import com.expensetracker.entity.FamilyInvitation;
import com.expensetracker.entity.Loan;
import com.expensetracker.entity.Notification;
import com.expensetracker.entity.PlannedTransaction;
import com.expensetracker.entity.SavingsGoal;
import com.expensetracker.entity.User;
import com.expensetracker.entity.UserSettings;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.FamilyInvitationRepository;
import com.expensetracker.repository.LoanRepository;
import com.expensetracker.repository.NotificationRepository;
import com.expensetracker.repository.PlannedTransactionRepository;
import com.expensetracker.repository.SavingsGoalRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Generates deduplicated, preference-aware financial alerts and manages user notification history.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final BigDecimal FIFTY = new BigDecimal("50");

    private final NotificationRepository notificationRepository;
    private final BudgetService budgetService;
    private final LoanRepository loanRepository;
    private final PlannedTransactionRepository plannedRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final FamilyInvitationRepository familyInvitationRepository;
    private final SettingsService settingsService;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public NotificationListResponse listAll(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        evaluateAlertsForUser(user);

        List<NotificationResponse> items = notificationRepository
                .findByUserIdOrderByCreatedAtDescIdDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();

        long unreadCount = items.stream().filter(n -> !n.isRead()).count();
        return NotificationListResponse.builder()
                .items(items)
                .unreadCount(unreadCount)
                .build();
    }

    @Transactional
    public NotificationListResponse listUnread(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        evaluateAlertsForUser(user);

        List<NotificationResponse> items = notificationRepository
                .findByUserIdAndReadFalseOrderByCreatedAtDescIdDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();

        return NotificationListResponse.builder()
                .items(items)
                .unreadCount(items.size())
                .build();
    }

    @Transactional
    public NotificationResponse markRead(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Notification notification = notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!notification.isRead()) {
            notification.setRead(true);
            notification = notificationRepository.save(notification);
        }
        return toResponse(notification);
    }

    @Transactional
    public int markAllRead(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        return notificationRepository.markAllReadByUserId(user.getId());
    }

    @Transactional
    public void delete(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Notification notification = notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        notificationRepository.delete(notification);
    }

    /**
     * Evaluates real budgets, upcoming EMIs, planned bills, and savings milestones using strict deduplication keys.
     */
    public void evaluateAlertsForUser(User user) {
        UserSettings settings = settingsService.getOrCreateSettings(user);
        NotificationPreferencesDto prefs = settingsService.parsePrefs(settings.getNotificationPreferences());
        String currency = settings.getPreferredCurrency() != null ? settings.getPreferredCurrency() : "INR";
        LocalDate today = LocalDate.now();

        if (prefs.isBudgetAlerts()) {
            evaluateBudgetAlerts(user, currency);
        }
        if (prefs.isEmiReminders()) {
            evaluateEmiReminders(user, currency, today);
        }
        if (prefs.isBillReminders()) {
            evaluatePlannedReminders(user, currency, today);
        }
        if (prefs.isSavingsMilestones()) {
            evaluateSavingsMilestones(user);
        }
        syncFamilyInvitationAlerts(user);
    }

    private void syncFamilyInvitationAlerts(User user) {
        if (user.getEmail() == null) {
            return;
        }
        Instant now = Instant.now();
        List<FamilyInvitation> pendingInvites = familyInvitationRepository
                .findByInvitedEmailIgnoreCaseAndStatusOrderByCreatedAtDesc(user.getEmail(), "PENDING");
        for (FamilyInvitation inv : pendingInvites) {
            if (inv.getExpiresAt() == null || !inv.getExpiresAt().isAfter(now)) {
                continue;
            }
            String familyName = inv.getFamily().getFamilyName();
            String inviterName = inv.getInvitedBy().getFullName();
            saveIfUnique(
                    user,
                    "Family Invitation: " + familyName,
                    String.format("%s invited you to join \"%s\" as %s.", inviterName, familyName, inv.getRole()),
                    "FAMILY_INVITATION",
                    inv.getId(),
                    "FAMILY_INVITE:" + inv.getId()
            );
        }
    }

    private void evaluateBudgetAlerts(User user, String currency) {
        BudgetListResponse budgets = budgetService.list(user.getEmail(), null);
        for (BudgetResponse budget : budgets.getItems()) {
            if ("EXCEEDED".equals(budget.getAlertStatus())) {
                saveIfUnique(
                        user,
                        "Budget Exceeded: " + budget.getName(),
                        String.format("%s %s spent against a limit of %s %s (%s%% used).",
                                currency, budget.getSpentAmount(), currency, budget.getAmountLimit(),
                                budget.getPercentageUsed()),
                        "BUDGET_EXCEEDED",
                        budget.getId(),
                        "BUDGET:" + budget.getId() + ":EXCEEDED:" + budget.getStartDate()
                );
            } else if ("APPROACHING".equals(budget.getAlertStatus())) {
                saveIfUnique(
                        user,
                        "Budget Approaching Limit: " + budget.getName(),
                        String.format("You have used %s%% (%s %s of %s %s) of this budget.",
                                budget.getPercentageUsed(), currency, budget.getSpentAmount(),
                                currency, budget.getAmountLimit()),
                        "BUDGET_APPROACHING",
                        budget.getId(),
                        "BUDGET:" + budget.getId() + ":APPROACHING:" + budget.getStartDate()
                );
            }
        }
    }

    private void evaluateEmiReminders(User user, String currency, LocalDate today) {
        LocalDate windowEnd = today.plusDays(7);
        List<Loan> loans = loanRepository.findByUserIdOrderByStatusAscNextDueDateAscIdDesc(user.getId());
        for (Loan loan : loans) {
            if (!"ACTIVE".equals(loan.getStatus()) || loan.getNextDueDate() == null) {
                continue;
            }
            LocalDate due = loan.getNextDueDate();
            if (!due.isBefore(today.minusDays(1)) && !due.isAfter(windowEnd)) {
                saveIfUnique(
                        user,
                        "Upcoming EMI: " + loan.getLoanName(),
                        String.format("EMI of %s %s is due on %s.",
                                currency, loan.getMonthlyEmi(), due),
                        "EMI_UPCOMING",
                        loan.getId(),
                        "EMI:" + loan.getId() + ":" + due
                );
            }
        }
    }

    private void evaluatePlannedReminders(User user, String currency, LocalDate today) {
        LocalDate windowEnd = today.plusDays(7);
        List<PlannedTransaction> planned = plannedRepository
                .findByUserIdAndStatusAndPlannedDateBetween(user.getId(), "PLANNED", today, windowEnd);

        for (PlannedTransaction item : planned) {
            if ("BILL".equals(item.getTransactionType()) || "EMI".equals(item.getTransactionType())) {
                saveIfUnique(
                        user,
                        "Upcoming Planned " + item.getTransactionType() + ": " + item.getTitle(),
                        String.format("Scheduled for %s (%s %s).",
                                item.getPlannedDate(), currency, item.getAmount()),
                        "BILL_UPCOMING",
                        item.getId(),
                        "PLANNER:" + item.getId() + ":" + item.getPlannedDate()
                );
            }
        }
    }

    private void evaluateSavingsMilestones(User user) {
        List<SavingsGoal> goals = savingsGoalRepository.findByUserIdOrderByTargetDateAscIdDesc(user.getId());
        for (SavingsGoal goal : goals) {
            if (goal.getTargetAmount().compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            BigDecimal pct = goal.getCurrentAmount()
                    .multiply(ONE_HUNDRED)
                    .divide(goal.getTargetAmount(), 2, RoundingMode.HALF_UP);

            if (pct.compareTo(ONE_HUNDRED) >= 0) {
                saveIfUnique(
                        user,
                        "Savings Goal Reached: " + goal.getGoalName(),
                        "Congratulations! You have reached 100% of your savings target.",
                        "SAVINGS_MILESTONE",
                        goal.getId(),
                        "SAVINGS:" + goal.getId() + ":100"
                );
            } else if (pct.compareTo(FIFTY) >= 0) {
                saveIfUnique(
                        user,
                        "Halfway to Goal: " + goal.getGoalName(),
                        String.format("You have saved %s%% toward %s.", pct, goal.getGoalName()),
                        "SAVINGS_MILESTONE",
                        goal.getId(),
                        "SAVINGS:" + goal.getId() + ":50"
                );
            }
        }
    }

    private void saveIfUnique(
            User user,
            String title,
            String message,
            String type,
            Long relatedEntityId,
            String dedupKey) {
        if (notificationRepository.existsByUserIdAndDedupKey(user.getId(), dedupKey)) {
            return;
        }
        try {
            notificationRepository.save(Notification.builder()
                    .user(user)
                    .title(title)
                    .message(message)
                    .notificationType(type)
                    .relatedEntityId(relatedEntityId)
                    .dedupKey(dedupKey)
                    .read(false)
                    .build());
        } catch (DataIntegrityViolationException ex) {
            log.debug("Skipped duplicate notification with key {}", dedupKey);
        }
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .title(n.getTitle())
                .message(n.getMessage())
                .notificationType(n.getNotificationType())
                .relatedEntityId(n.getRelatedEntityId())
                .read(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
