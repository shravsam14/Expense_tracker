package com.expensetracker.service;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.CategoryBreakdownResponse;
import com.expensetracker.dto.CategoryBreakdownResponse.CategorySlice;
import com.expensetracker.dto.DashboardOverviewResponse;
import com.expensetracker.dto.LoanListResponse;
import com.expensetracker.dto.LoanResponse;
import com.expensetracker.dto.PlannedTransactionResponse;
import com.expensetracker.dto.RecentTransactionResponse;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.UpcomingPaymentResponse;
import com.expensetracker.dto.WeeklySpendingResponse;
import com.expensetracker.dto.WeeklySpendingResponse.DailyPoint;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.Income;
import com.expensetracker.entity.SavingsGoal;
import com.expensetracker.entity.User;
import com.expensetracker.repository.EmiPaymentRepository;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.SavingsGoalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Computes user-scoped dashboard aggregates reusing Stage B, C, and D services.
 */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final BigDecimal SEVEN = new BigDecimal("7");

    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final EmiPaymentRepository emiPaymentRepository;
    private final BudgetService budgetService;
    private final SavingsService savingsService;
    private final LoanService loanService;
    private final PlannerService plannerService;
    private final LedgerSupport ledgerSupport;

    @Transactional(readOnly = true)
    public DashboardOverviewResponse getOverview(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());
        LocalDate prevMonthStart = monthStart.minusMonths(1);
        LocalDate prevMonthEnd = monthStart.minusDays(1);

        BigDecimal totalIncome = incomeRepository.sumAmountByUserId(user.getId());
        BigDecimal totalExpenses = expenseRepository.sumAmountByUserId(user.getId());
        BigDecimal netCashflow = totalIncome.subtract(totalExpenses);

        // Total net savings reserved across all user savings goals (contributions - withdrawals)
        BigDecimal totalReservedSavings = savingsGoalRepository.findByUserIdOrderByTargetDateAscIdDesc(user.getId())
                .stream()
                .map(SavingsGoal::getCurrentAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalEmiPaid = emiPaymentRepository.sumTotalPaidByUserId(user.getId());

        // Application-calculated balance avoids double-counting movements stored in dedicated modules
        BigDecimal calculatedBalance = netCashflow
                .subtract(totalReservedSavings)
                .subtract(totalEmiPaid);

        List<Expense> currentMonthExpenseList = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), monthStart, monthEnd);
        BigDecimal todayExpenses = currentMonthExpenseList.stream()
                .filter(e -> today.equals(e.getTransactionDate()))
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal currentMonthExpenses = currentMonthExpenseList.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal previousMonthExpenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                        user.getId(), prevMonthStart, prevMonthEnd)
                .stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal currentMonthIncome = incomeRepository.sumAmountByUserIdAndDateBetween(
                user.getId(), monthStart, monthEnd);
        BigDecimal previousMonthIncome = incomeRepository.sumAmountByUserIdAndDateBetween(
                user.getId(), prevMonthStart, prevMonthEnd);

        BigDecimal expenseMomChange = computePercentChange(currentMonthExpenses, previousMonthExpenses);
        BigDecimal incomeMomChange = computePercentChange(currentMonthIncome, previousMonthIncome);

        SavingsListResponse savings = savingsService.listGoals(userEmail);
        LoanListResponse loans = loanService.list(userEmail);
        BudgetListResponse budgets = budgetService.list(userEmail, null);

        BigDecimal budgetCap = budgets.getOverallBudgetLimit().compareTo(BigDecimal.ZERO) > 0
                ? budgets.getOverallBudgetLimit()
                : budgets.getCategoryBudgetLimit();
        BigDecimal budgetSpent = budgets.getDeduplicatedSpent();
        BigDecimal budgetUsagePercent = budgetCap.compareTo(BigDecimal.ZERO) > 0
                ? budgetSpent.multiply(ONE_HUNDRED).divide(budgetCap, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        boolean hasAnyRecords = totalIncome.compareTo(BigDecimal.ZERO) > 0
                || totalExpenses.compareTo(BigDecimal.ZERO) > 0
                || budgets.getTotalCount() > 0
                || savings.getTotalCount() > 0
                || loans.getTotalCount() > 0;

        List<String> observations = buildObservations(
                currentMonthIncome,
                currentMonthExpenses,
                previousMonthExpenses,
                expenseMomChange,
                currentMonthExpenseList,
                budgets);

        return DashboardOverviewResponse.builder()
                .totalIncome(totalIncome)
                .totalExpenses(totalExpenses)
                .netCashflow(netCashflow)
                .calculatedBalance(calculatedBalance)
                .balanceLabel("Application-Calculated Balance")
                .balanceFormula("Total Income − Total Expenses − Reserved Savings − Confirmed EMI Payments (not connected to bank accounts)")
                .todayExpenses(todayExpenses)
                .currentMonthExpenses(currentMonthExpenses)
                .currentMonthIncome(currentMonthIncome)
                .previousMonthExpenses(previousMonthExpenses)
                .previousMonthIncome(previousMonthIncome)
                .expenseMomChangePercent(expenseMomChange)
                .incomeMomChangePercent(incomeMomChange)
                .totalActiveSavings(savings.getTotalActiveSaved())
                .totalSavingsTarget(savings.getTotalTargetAmount())
                .activeSavingsGoalsCount(savings.getActiveCount())
                .totalOutstandingLoans(loans.getTotalOutstanding())
                .monthlyEmiCommitment(loans.getTotalMonthlyEmiCommitment())
                .totalEmiPaid(totalEmiPaid)
                .activeLoansCount(loans.getActiveCount())
                .overallBudgetLimit(budgetCap)
                .overallBudgetSpent(budgetSpent)
                .overallBudgetUsagePercent(budgetUsagePercent)
                .approachingBudgetsCount(budgets.getApproachingCount())
                .exceededBudgetsCount(budgets.getExceededCount())
                .currentMonthStart(monthStart)
                .currentMonthEnd(monthEnd)
                .hasAnyRecords(hasAnyRecords)
                .observations(observations)
                .build();
    }

    @Transactional(readOnly = true)
    public WeeklySpendingResponse getWeeklySpending(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(6);

        List<Expense> expenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), startDate, endDate);

        Map<LocalDate, List<Expense>> byDay = expenses.stream()
                .collect(Collectors.groupingBy(Expense::getTransactionDate));

        List<DailyPoint> days = new ArrayList<>();
        BigDecimal weeklyTotal = BigDecimal.ZERO;

        for (int i = 0; i < 7; i++) {
            LocalDate day = startDate.plusDays(i);
            List<Expense> dayList = byDay.getOrDefault(day, List.of());
            BigDecimal daySum = dayList.stream()
                    .map(Expense::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            weeklyTotal = weeklyTotal.add(daySum);

            days.add(DailyPoint.builder()
                    .date(day)
                    .dayLabel(day.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH))
                    .amount(daySum)
                    .transactionCount(dayList.size())
                    .build());
        }

        BigDecimal averageDailySpend = weeklyTotal.divide(SEVEN, 2, RoundingMode.HALF_UP);

        return WeeklySpendingResponse.builder()
                .startDate(startDate)
                .endDate(endDate)
                .weeklyTotal(weeklyTotal)
                .averageDailySpend(averageDailySpend)
                .days(days)
                .build();
    }

    @Transactional(readOnly = true)
    public CategoryBreakdownResponse getCategoryBreakdown(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        LocalDate today = LocalDate.now();
        LocalDate start = today.withDayOfMonth(1);
        LocalDate end = today.withDayOfMonth(today.lengthOfMonth());
        LocalDate prevStart = start.minusMonths(1);
        LocalDate prevEnd = start.minusDays(1);

        List<Expense> current = expenseRepository.findByUserIdAndTransactionDateBetween(user.getId(), start, end);
        List<Expense> previous = expenseRepository.findByUserIdAndTransactionDateBetween(user.getId(), prevStart, prevEnd);

        return buildCategoryBreakdown(start, end, current, previous);
    }

    @Transactional(readOnly = true)
    public List<RecentTransactionResponse> getRecentTransactions(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        List<RecentTransactionResponse> merged = new ArrayList<>();
        for (Expense e : expenseRepository.findTop10ByUserIdOrderByTransactionDateDescIdDesc(user.getId())) {
            merged.add(RecentTransactionResponse.builder()
                    .id(e.getId())
                    .type("EXPENSE")
                    .title(e.getDescription())
                    .category(e.getCategory())
                    .amount(e.getAmount())
                    .date(e.getTransactionDate())
                    .paymentMethodOrSource(e.getPaymentMethod())
                    .shared(e.isShared())
                    .createdAt(e.getCreatedAt())
                    .build());
        }
        for (Income i : incomeRepository.findTop10ByUserIdOrderByIncomeDateDescIdDesc(user.getId())) {
            merged.add(RecentTransactionResponse.builder()
                    .id(i.getId())
                    .type("INCOME")
                    .title(i.getDescription())
                    .category(i.getCategory())
                    .amount(i.getAmount())
                    .date(i.getIncomeDate())
                    .paymentMethodOrSource(i.getSourceName())
                    .shared(false)
                    .createdAt(i.getCreatedAt())
                    .build());
        }

        return merged.stream()
                .sorted(Comparator
                        .comparing(RecentTransactionResponse::getDate, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(RecentTransactionResponse::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(10)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UpcomingPaymentResponse> getUpcomingPayments(String userEmail) {
        LocalDate today = LocalDate.now();
        LocalDate horizon = today.plusDays(30);

        List<UpcomingPaymentResponse> upcoming = new ArrayList<>();

        LoanListResponse loans = loanService.list(userEmail);
        for (LoanResponse loan : loans.getItems()) {
            if ("ACTIVE".equals(loan.getStatus())
                    && loan.getNextDueDate() != null
                    && !loan.getNextDueDate().isBefore(today.minusDays(1))
                    && !loan.getNextDueDate().isAfter(horizon)) {
                upcoming.add(UpcomingPaymentResponse.builder()
                        .id(loan.getId())
                        .sourceType("LOAN_EMI")
                        .title(loan.getLoanName())
                        .category("EMI")
                        .amount(loan.getMonthlyEmi())
                        .dueDate(loan.getNextDueDate())
                        .daysUntilDue(ChronoUnit.DAYS.between(today, loan.getNextDueDate()))
                        .status(loan.getStatus())
                        .build());
            }
        }

        List<PlannedTransactionResponse> planned = plannerService.list(
                userEmail, today, horizon, null, "PLANNED");
        for (PlannedTransactionResponse item : planned) {
            if ("INCOME".equals(item.getTransactionType())) {
                continue;
            }
            upcoming.add(UpcomingPaymentResponse.builder()
                    .id(item.getId())
                    .sourceType("PLANNER")
                    .title(item.getTitle())
                    .category(item.getTransactionType())
                    .amount(item.getAmount())
                    .dueDate(item.getPlannedDate())
                    .daysUntilDue(ChronoUnit.DAYS.between(today, item.getPlannedDate()))
                    .status(item.getStatus())
                    .build());
        }

        return upcoming.stream()
                .sorted(Comparator.comparing(UpcomingPaymentResponse::getDueDate))
                .limit(8)
                .toList();
    }

    @Transactional(readOnly = true)
    public SavingsListResponse getSavingsProgress(String userEmail) {
        return savingsService.listGoals(userEmail);
    }

    public CategoryBreakdownResponse buildCategoryBreakdown(
            LocalDate start,
            LocalDate end,
            List<Expense> currentExpenses,
            List<Expense> previousExpenses) {
        BigDecimal total = currentExpenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> prevByCat = previousExpenses.stream()
                .collect(Collectors.groupingBy(
                        Expense::getCategory,
                        Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)));

        Map<String, List<Expense>> currentByCat = currentExpenses.stream()
                .collect(Collectors.groupingBy(Expense::getCategory));

        List<CategorySlice> slices = currentByCat.entrySet().stream()
                .map(entry -> {
                    String cat = entry.getKey();
                    List<Expense> catList = entry.getValue();
                    BigDecimal amount = catList.stream()
                            .map(Expense::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal pct = total.compareTo(BigDecimal.ZERO) > 0
                            ? amount.multiply(ONE_HUNDRED).divide(total, 2, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO;
                    return CategorySlice.builder()
                            .category(cat)
                            .amount(amount)
                            .percentage(pct)
                            .transactionCount(catList.size())
                            .previousPeriodAmount(prevByCat.getOrDefault(cat, BigDecimal.ZERO))
                            .build();
                })
                .sorted(Comparator.comparing(CategorySlice::getAmount).reversed())
                .toList();

        return CategoryBreakdownResponse.builder()
                .startDate(start)
                .endDate(end)
                .totalAmount(total)
                .categories(slices)
                .build();
    }

    public BigDecimal computePercentChange(BigDecimal current, BigDecimal previous) {
        if (previous == null || previous.compareTo(BigDecimal.ZERO) == 0) {
            return current != null && current.compareTo(BigDecimal.ZERO) > 0
                    ? ONE_HUNDRED
                    : BigDecimal.ZERO;
        }
        return current.subtract(previous)
                .multiply(ONE_HUNDRED)
                .divide(previous, 2, RoundingMode.HALF_UP);
    }

    private List<String> buildObservations(
            BigDecimal monthIncome,
            BigDecimal monthExpenses,
            BigDecimal prevMonthExpenses,
            BigDecimal expenseMomChange,
            List<Expense> monthExpenseList,
            BudgetListResponse budgets) {
        List<String> notes = new ArrayList<>();

        if (monthExpenseList.isEmpty() && monthIncome.compareTo(BigDecimal.ZERO) == 0) {
            return notes;
        }

        if (prevMonthExpenses.compareTo(BigDecimal.ZERO) > 0 && monthExpenses.compareTo(BigDecimal.ZERO) > 0) {
            String dir = expenseMomChange.compareTo(BigDecimal.ZERO) >= 0 ? "higher" : "lower";
            notes.add(String.format("This month's spending is %s%% %s than last month.",
                    expenseMomChange.abs().stripTrailingZeros().toPlainString(), dir));
        }

        if (!monthExpenseList.isEmpty()) {
            Map.Entry<String, BigDecimal> top = monthExpenseList.stream()
                    .collect(Collectors.groupingBy(
                            Expense::getCategory,
                            Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)))
                    .entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .orElse(null);

            if (top != null && monthExpenses.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal share = top.getValue().multiply(ONE_HUNDRED)
                        .divide(monthExpenses, 0, RoundingMode.HALF_UP);
                notes.add(String.format("%s accounts for %s%% of your current month spending.",
                        top.getKey(), share.toPlainString()));
            }
        }

        if (budgets.getExceededCount() > 0) {
            notes.add(String.format("%d budget(s) have exceeded their spending limit.", budgets.getExceededCount()));
        } else if (budgets.getApproachingCount() > 0) {
            notes.add(String.format("%d budget(s) have reached 80%% or more of their limit.", budgets.getApproachingCount()));
        }

        return notes;
    }
}
