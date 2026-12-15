package com.expensetracker.service;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.CategoryBreakdownResponse;
import com.expensetracker.dto.DashboardOverviewResponse;
import com.expensetracker.dto.LoanListResponse;
import com.expensetracker.dto.RecentTransactionResponse;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.WeeklySpendingResponse;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.Income;
import com.expensetracker.entity.SavingsGoal;
import com.expensetracker.entity.User;
import com.expensetracker.repository.EmiPaymentRepository;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.SavingsGoalRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock private ExpenseRepository expenseRepository;
    @Mock private IncomeRepository incomeRepository;
    @Mock private SavingsGoalRepository savingsGoalRepository;
    @Mock private EmiPaymentRepository emiPaymentRepository;
    @Mock private BudgetService budgetService;
    @Mock private SavingsService savingsService;
    @Mock private LoanService loanService;
    @Mock private PlannerService plannerService;
    @Mock private UserRepository userRepository;

    private DashboardService dashboardService;
    private User user;

    @BeforeEach
    void setUp() {
        dashboardService = new DashboardService(
                expenseRepository, incomeRepository, savingsGoalRepository, emiPaymentRepository,
                budgetService, savingsService, loanService, plannerService,
                new LedgerSupport(userRepository));
        user = User.builder().id(1L).fullName("Alex").email("alex@example.com").password("x").build();
    }

    @Test
    void overviewComputesConsistentApplicationCalculatedBalanceWithoutDoubleCounting() {
        LocalDate today = LocalDate.now();
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(incomeRepository.sumAmountByUserId(1L)).thenReturn(new BigDecimal("50000.00"));
        when(expenseRepository.sumAmountByUserId(1L)).thenReturn(new BigDecimal("15000.00"));
        when(savingsGoalRepository.findByUserIdOrderByTargetDateAscIdDesc(1L)).thenReturn(List.of(
                SavingsGoal.builder().id(1L).currentAmount(new BigDecimal("5000.00")).build()
        ));
        when(emiPaymentRepository.sumTotalPaidByUserId(1L)).thenReturn(new BigDecimal("2500.00"));

        when(expenseRepository.findByUserIdAndTransactionDateBetween(eq(1L), any(), any())).thenReturn(List.of(
                Expense.builder().id(10L).amount(new BigDecimal("500.00")).category("Food")
                        .transactionDate(today).build()
        ));
        when(incomeRepository.sumAmountByUserIdAndDateBetween(eq(1L), any(), any()))
                .thenReturn(new BigDecimal("50000.00"));

        when(savingsService.listGoals("alex@example.com")).thenReturn(
                SavingsListResponse.builder()
                        .items(List.of()).totalCount(1).totalActiveSaved(new BigDecimal("5000.00"))
                        .totalTargetAmount(new BigDecimal("10000.00")).activeCount(1).build());
        when(loanService.list("alex@example.com")).thenReturn(
                LoanListResponse.builder()
                        .items(List.of()).totalCount(1).totalOutstanding(new BigDecimal("20000.00"))
                        .totalMonthlyEmiCommitment(new BigDecimal("2500.00")).activeCount(1).build());
        when(budgetService.list("alex@example.com", null)).thenReturn(
                BudgetListResponse.builder()
                        .items(List.of()).totalCount(1)
                        .overallBudgetLimit(new BigDecimal("10000.00"))
                        .categoryBudgetLimit(BigDecimal.ZERO)
                        .deduplicatedSpent(new BigDecimal("2500.00"))
                        .approachingCount(0).exceededCount(0).build());

        DashboardOverviewResponse overview = dashboardService.getOverview("alex@example.com");

        // 50000 - 15000 = 35000 net cashflow; 35000 - 5000 savings - 2500 EMI = 27500 calculatedBalance
        assertThat(overview.getNetCashflow()).isEqualByComparingTo("35000.00");
        assertThat(overview.getCalculatedBalance()).isEqualByComparingTo("27500.00");
        assertThat(overview.getBalanceLabel()).isEqualTo("Application-Calculated Balance");
        assertThat(overview.getTodayExpenses()).isEqualByComparingTo("500.00");
        assertThat(overview.getOverallBudgetUsagePercent()).isEqualByComparingTo("25.00");
        assertThat(overview.isHasAnyRecords()).isTrue();
    }

    @Test
    void weeklySpendingAndCategoryAndRecentTransactionsAggregateRealRecords() {
        LocalDate today = LocalDate.now();
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(expenseRepository.findByUserIdAndTransactionDateBetween(eq(1L), any(), any())).thenReturn(List.of(
                Expense.builder().id(1L).amount(new BigDecimal("700.00")).category("Food")
                        .transactionDate(today).build()
        ));

        WeeklySpendingResponse weekly = dashboardService.getWeeklySpending("alex@example.com");
        assertThat(weekly.getDays()).hasSize(7);
        assertThat(weekly.getWeeklyTotal()).isEqualByComparingTo("700.00");
        assertThat(weekly.getAverageDailySpend()).isEqualByComparingTo("100.00");

        CategoryBreakdownResponse categories = dashboardService.getCategoryBreakdown("alex@example.com");
        assertThat(categories.getTotalAmount()).isEqualByComparingTo("700.00");
        assertThat(categories.getCategories()).hasSize(1);
        assertThat(categories.getCategories().get(0).getCategory()).isEqualTo("Food");

        when(expenseRepository.findTop10ByUserIdOrderByTransactionDateDescIdDesc(1L)).thenReturn(List.of(
                Expense.builder().id(1L).amount(new BigDecimal("700.00")).category("Food")
                        .description("Lunch").transactionDate(today).paymentMethod("UPI")
                        .createdAt(Instant.now()).build()
        ));
        when(incomeRepository.findTop10ByUserIdOrderByIncomeDateDescIdDesc(1L)).thenReturn(List.of(
                Income.builder().id(2L).amount(new BigDecimal("5000.00")).category("Freelancing")
                        .description("Project").incomeDate(today).sourceName("Client")
                        .createdAt(Instant.now()).build()
        ));

        List<RecentTransactionResponse> recent = dashboardService.getRecentTransactions("alex@example.com");
        assertThat(recent).hasSize(2);
    }
}
