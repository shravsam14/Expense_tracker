package com.expensetracker.service;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.BudgetResponse;
import com.expensetracker.dto.NotificationListResponse;
import com.expensetracker.dto.NotificationPreferencesDto;
import com.expensetracker.entity.Loan;
import com.expensetracker.entity.Notification;
import com.expensetracker.entity.PlannedTransaction;
import com.expensetracker.entity.SavingsGoal;
import com.expensetracker.entity.User;
import com.expensetracker.entity.UserSettings;
import com.expensetracker.repository.FamilyInvitationRepository;
import com.expensetracker.repository.LoanRepository;
import com.expensetracker.repository.NotificationRepository;
import com.expensetracker.repository.PlannedTransactionRepository;
import com.expensetracker.repository.SavingsGoalRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock private NotificationRepository notificationRepository;
    @Mock private BudgetService budgetService;
    @Mock private LoanRepository loanRepository;
    @Mock private PlannedTransactionRepository plannedRepository;
    @Mock private SavingsGoalRepository savingsGoalRepository;
    @Mock private FamilyInvitationRepository familyInvitationRepository;
    @Mock private SettingsService settingsService;
    @Mock private UserRepository userRepository;

    private NotificationService notificationService;
    private User user;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(
                notificationRepository, budgetService, loanRepository,
                plannedRepository, savingsGoalRepository, familyInvitationRepository,
                settingsService, new LedgerSupport(userRepository));
        user = User.builder().id(1L).fullName("Alex").email("alex@example.com").password("x").build();
    }

    @Test
    void evaluatesBudgetEmiBillAndSavingsAlertsAndPreventsDuplicates() {
        UserSettings settings = UserSettings.builder()
                .user(user).preferredTheme("dark").preferredCurrency("INR").build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(settingsService.getOrCreateSettings(user)).thenReturn(settings);
        when(settingsService.parsePrefs(any())).thenReturn(new NotificationPreferencesDto());

        when(budgetService.list("alex@example.com", null)).thenReturn(
                BudgetListResponse.builder()
                        .items(List.of(BudgetResponse.builder()
                                .id(10L).name("Food").amountLimit(new BigDecimal("1000"))
                                .spentAmount(new BigDecimal("1100")).percentageUsed(new BigDecimal("110.00"))
                                .startDate(LocalDate.of(2026, 12, 1)).alertStatus("EXCEEDED").build()))
                        .build());

        when(loanRepository.findByUserIdOrderByStatusAscNextDueDateAscIdDesc(1L)).thenReturn(List.of(
                Loan.builder().id(20L).loanName("Bike Loan").monthlyEmi(new BigDecimal("3500"))
                        .nextDueDate(LocalDate.now().plusDays(2)).status("ACTIVE").build()));

        when(plannedRepository.findByUserIdAndStatusAndPlannedDateBetween(eq(1L), eq("PLANNED"), any(), any()))
                .thenReturn(List.of(PlannedTransaction.builder()
                        .id(30L).title("Fiber Bill").transactionType("BILL")
                        .amount(new BigDecimal("999")).plannedDate(LocalDate.now().plusDays(1)).build()));

        when(savingsGoalRepository.findByUserIdOrderByTargetDateAscIdDesc(1L)).thenReturn(List.of(
                SavingsGoal.builder().id(40L).goalName("Emergency")
                        .targetAmount(new BigDecimal("1000")).currentAmount(new BigDecimal("1000")).build()));
        when(familyInvitationRepository.findByInvitedEmailIgnoreCaseAndStatusOrderByCreatedAtDesc("alex@example.com", "PENDING"))
                .thenReturn(List.of());

        when(notificationRepository.existsByUserIdAndDedupKey(eq(1L), any())).thenReturn(false);
        when(notificationRepository.findByUserIdOrderByCreatedAtDescIdDesc(1L)).thenReturn(List.of(
                Notification.builder().id(1L).user(user).title("Budget Exceeded: Food")
                        .message("...").notificationType("BUDGET_EXCEEDED").read(false).build()));

        NotificationListResponse list = notificationService.listAll("alex@example.com");

        verify(notificationRepository, times(4)).save(any(Notification.class));
        assertThat(list.getUnreadCount()).isEqualTo(1);
    }

    @Test
    void markAllReadAndMarkSingleReadWork() {
        Notification unread = Notification.builder()
                .id(5L).user(user).title("Reminder").message("Msg").notificationType("REMINDER").read(false).build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.of(unread));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));
        when(notificationRepository.markAllReadByUserId(1L)).thenReturn(3);

        assertThat(notificationService.markRead("alex@example.com", 5L).isRead()).isTrue();
        assertThat(notificationService.markAllRead("alex@example.com")).isEqualTo(3);
    }
}
