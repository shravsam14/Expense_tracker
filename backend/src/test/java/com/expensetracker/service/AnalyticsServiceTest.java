package com.expensetracker.service;

import com.expensetracker.dto.AnalyticsSummaryResponse;
import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.MemberComparisonResponse;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.SavingsTrendsResponse;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.Income;
import com.expensetracker.entity.SavingsTransaction;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.SavingsTransactionRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock private ExpenseRepository expenseRepository;
    @Mock private IncomeRepository incomeRepository;
    @Mock private SavingsTransactionRepository savingsTransactionRepository;
    @Mock private BudgetService budgetService;
    @Mock private SavingsService savingsService;
    @Mock private FamilyService familyService;
    @Mock private UserRepository userRepository;

    private AnalyticsService analyticsService;
    private User user;

    @BeforeEach
    void setUp() {
        LedgerSupport ledgerSupport = new LedgerSupport(userRepository);
        DashboardService dashboardService = new DashboardService(
                expenseRepository, incomeRepository, null, null,
                budgetService, savingsService, null, null, ledgerSupport);
        analyticsService = new AnalyticsService(
                expenseRepository, incomeRepository, savingsTransactionRepository,
                dashboardService, budgetService, savingsService, familyService, ledgerSupport);
        user = User.builder().id(1L).fullName("Alex").email("alex@example.com").password("x").build();
    }

    @Test
    void customRangeComputesSummaryAndRejectsInvalidDates() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> analyticsService.getSummary(
                "alex@example.com", "CUSTOM",
                LocalDate.of(2026, 12, 20), LocalDate.of(2026, 12, 1)))
                .isInstanceOf(InvalidInputException.class);

        when(expenseRepository.findByUserIdAndTransactionDateBetween(
                eq(1L), eq(LocalDate.of(2026, 12, 1)), eq(LocalDate.of(2026, 12, 10))))
                .thenReturn(List.of(
                        Expense.builder().id(1L).amount(new BigDecimal("2000.00")).category("Food")
                                .transactionDate(LocalDate.of(2026, 12, 5)).build()));
        when(incomeRepository.findByUserIdAndIncomeDateBetween(
                eq(1L), eq(LocalDate.of(2026, 12, 1)), eq(LocalDate.of(2026, 12, 10))))
                .thenReturn(List.of(
                        Income.builder().id(1L).amount(new BigDecimal("10000.00")).category("Salary")
                                .incomeDate(LocalDate.of(2026, 12, 2)).build()));
        when(expenseRepository.findByUserIdAndTransactionDateBetween(
                eq(1L), eq(LocalDate.of(2026, 11, 21)), eq(LocalDate.of(2026, 11, 30))))
                .thenReturn(List.of());
        when(incomeRepository.findByUserIdAndIncomeDateBetween(
                eq(1L), eq(LocalDate.of(2026, 11, 21)), eq(LocalDate.of(2026, 11, 30))))
                .thenReturn(List.of());

        AnalyticsSummaryResponse summary = analyticsService.getSummary(
                "alex@example.com", "CUSTOM",
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 10));

        assertThat(summary.getTotalIncome()).isEqualByComparingTo("10000.00");
        assertThat(summary.getTotalExpenses()).isEqualByComparingTo("2000.00");
        assertThat(summary.getNetCashflow()).isEqualByComparingTo("8000.00");
        assertThat(summary.getSavingsRatePercent()).isEqualByComparingTo("80.00");
    }

    @Test
    void savingsTrendsBuildsCumulativeTimelineFromTransactions() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(savingsTransactionRepository.findByUserIdOrderByTransactionDateAscIdAsc(1L)).thenReturn(List.of(
                SavingsTransaction.builder().amount(new BigDecimal("1000.00"))
                        .transactionType("CONTRIBUTION").transactionDate(LocalDate.of(2026, 12, 1)).build(),
                SavingsTransaction.builder().amount(new BigDecimal("250.00"))
                        .transactionType("WITHDRAWAL").transactionDate(LocalDate.of(2026, 12, 3)).build()
        ));
        when(savingsService.listGoals("alex@example.com")).thenReturn(
                SavingsListResponse.builder().items(List.of()).build());

        SavingsTrendsResponse trends = analyticsService.getSavingsTrends("alex@example.com");

        assertThat(trends.getTotalContributions()).isEqualByComparingTo("1000.00");
        assertThat(trends.getTotalWithdrawals()).isEqualByComparingTo("250.00");
        assertThat(trends.getCurrentTotalSaved()).isEqualByComparingTo("750.00");
        assertThat(trends.getTimeline()).hasSize(2);
        assertThat(trends.getTimeline().get(1).getCumulativeBalance()).isEqualByComparingTo("750.00");
    }

    @Test
    void memberComparisonPropagatesFamilyAuthorizationError() {
        when(familyService.listMyFamilies("alex@example.com")).thenReturn(List.of(
                com.expensetracker.dto.FamilySummaryResponse.builder().id(1L).familyName("Home").build()));
        when(familyService.getFamilyDetail("alex@example.com", 99L))
                .thenThrow(new AccessDeniedException("Unauthorized"));

        assertThatThrownBy(() -> analyticsService.getMemberComparison("alex@example.com", 99L))
                .isInstanceOf(AccessDeniedException.class);
    }
}
