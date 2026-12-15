package com.expensetracker.service;

import com.expensetracker.dto.AnalyticsSummaryResponse;
import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.CashflowSeriesResponse;
import com.expensetracker.dto.CashflowSeriesResponse.CashflowPoint;
import com.expensetracker.dto.CategoryBreakdownResponse;
import com.expensetracker.dto.CustomRangeReportResponse;
import com.expensetracker.dto.FamilyDetailResponse;
import com.expensetracker.dto.FamilySummaryResponse;
import com.expensetracker.dto.MemberComparisonResponse;
import com.expensetracker.dto.MemberComparisonResponse.MemberShare;
import com.expensetracker.dto.MonthlyTrendsResponse;
import com.expensetracker.dto.MonthlyTrendsResponse.MonthPoint;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.SavingsTrendsResponse;
import com.expensetracker.dto.SavingsTrendsResponse.SavingsPoint;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.Income;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.SavingsTransaction;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.SavingsTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/**
 * Provides time-windowed analytics, comparisons, trends, and authorized shared-family breakdowns.
 */
@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private static final List<String> SUPPORTED_PERIODS =
            List.of("DAILY", "WEEKLY", "MONTHLY", "YEARLY", "CUSTOM");
    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("dd MMM", Locale.ENGLISH);
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;
    private final SavingsTransactionRepository savingsTransactionRepository;
    private final DashboardService dashboardService;
    private final BudgetService budgetService;
    private final SavingsService savingsService;
    private final FamilyService familyService;
    private final LedgerSupport ledgerSupport;

    @Transactional(readOnly = true)
    public AnalyticsSummaryResponse getSummary(
            String userEmail, String period, LocalDate startDate, LocalDate endDate) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        DateWindow window = resolveWindow(period, startDate, endDate);

        List<Expense> currentExpenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), window.start(), window.end());
        List<Income> currentIncomes = incomeRepository.findByUserIdAndIncomeDateBetween(
                user.getId(), window.start(), window.end());

        List<Expense> prevExpenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), window.prevStart(), window.prevEnd());
        List<Income> prevIncomes = incomeRepository.findByUserIdAndIncomeDateBetween(
                user.getId(), window.prevStart(), window.prevEnd());

        BigDecimal totalInc = sumIncomes(currentIncomes);
        BigDecimal totalExp = sumExpenses(currentExpenses);
        BigDecimal prevInc = sumIncomes(prevIncomes);
        BigDecimal prevExp = sumExpenses(prevExpenses);
        BigDecimal net = totalInc.subtract(totalExp);

        BigDecimal savingsRate = totalInc.compareTo(BigDecimal.ZERO) > 0
                ? net.multiply(ONE_HUNDRED).divide(totalInc, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return AnalyticsSummaryResponse.builder()
                .period(window.period())
                .startDate(window.start())
                .endDate(window.end())
                .previousStartDate(window.prevStart())
                .previousEndDate(window.prevEnd())
                .totalIncome(totalInc)
                .totalExpenses(totalExp)
                .netCashflow(net)
                .savingsRatePercent(savingsRate)
                .previousIncome(prevInc)
                .previousExpenses(prevExp)
                .incomeChangePercent(dashboardService.computePercentChange(totalInc, prevInc))
                .expenseChangePercent(dashboardService.computePercentChange(totalExp, prevExp))
                .expenseCount(currentExpenses.size())
                .incomeCount(currentIncomes.size())
                .build();
    }

    @Transactional(readOnly = true)
    public CashflowSeriesResponse getIncomeVsExpenses(
            String userEmail, String period, LocalDate startDate, LocalDate endDate) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        DateWindow window = resolveWindow(period, startDate, endDate);

        List<Expense> expenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), window.start(), window.end());
        List<Income> incomes = incomeRepository.findByUserIdAndIncomeDateBetween(
                user.getId(), window.start(), window.end());

        List<CashflowPoint> points = buildSeriesBuckets(window, expenses, incomes);

        return CashflowSeriesResponse.builder()
                .period(window.period())
                .startDate(window.start())
                .endDate(window.end())
                .points(points)
                .build();
    }

    @Transactional(readOnly = true)
    public CategoryBreakdownResponse getCategorySpending(
            String userEmail, String period, LocalDate startDate, LocalDate endDate) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        DateWindow window = resolveWindow(period, startDate, endDate);

        List<Expense> current = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), window.start(), window.end());
        List<Expense> previous = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), window.prevStart(), window.prevEnd());

        return dashboardService.buildCategoryBreakdown(window.start(), window.end(), current, previous);
    }

    @Transactional(readOnly = true)
    public MonthlyTrendsResponse getMonthlyTrends(String userEmail, Integer monthsCount) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        int count = (monthsCount != null && monthsCount >= 1 && monthsCount <= 24) ? monthsCount : 6;

        YearMonth currentMonth = YearMonth.now();
        YearMonth startMonth = currentMonth.minusMonths(count - 1L);
        LocalDate rangeStart = startMonth.atDay(1);
        LocalDate rangeEnd = currentMonth.atEndOfMonth();

        List<Expense> expenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), rangeStart, rangeEnd);
        List<Income> incomes = incomeRepository.findByUserIdAndIncomeDateBetween(
                user.getId(), rangeStart, rangeEnd);

        List<MonthPoint> months = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            YearMonth ym = startMonth.plusMonths(i);
            LocalDate ms = ym.atDay(1);
            LocalDate me = ym.atEndOfMonth();

            BigDecimal inc = incomes.stream()
                    .filter(in -> !in.getIncomeDate().isBefore(ms) && !in.getIncomeDate().isAfter(me))
                    .map(Income::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal exp = expenses.stream()
                    .filter(ex -> !ex.getTransactionDate().isBefore(ms) && !ex.getTransactionDate().isAfter(me))
                    .map(Expense::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            months.add(MonthPoint.builder()
                    .monthKey(ym.toString())
                    .monthLabel(ym.atDay(1).format(MONTH_FMT))
                    .income(inc)
                    .expenses(exp)
                    .net(inc.subtract(exp))
                    .build());
        }

        BudgetListResponse budgets = budgetService.list(userEmail, null);

        return MonthlyTrendsResponse.builder()
                .months(months)
                .budgetPerformance(budgets.getItems())
                .build();
    }

    @Transactional(readOnly = true)
    public SavingsTrendsResponse getSavingsTrends(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        List<SavingsTransaction> txs = savingsTransactionRepository
                .findByUserIdOrderByTransactionDateAscIdAsc(user.getId());

        Map<LocalDate, List<SavingsTransaction>> byDate = new TreeMap<>();
        for (SavingsTransaction tx : txs) {
            byDate.computeIfAbsent(tx.getTransactionDate(), k -> new ArrayList<>()).add(tx);
        }

        List<SavingsPoint> timeline = new ArrayList<>();
        BigDecimal running = BigDecimal.ZERO;
        BigDecimal totalContrib = BigDecimal.ZERO;
        BigDecimal totalWithdraw = BigDecimal.ZERO;

        for (Map.Entry<LocalDate, List<SavingsTransaction>> entry : byDate.entrySet()) {
            BigDecimal dayContrib = BigDecimal.ZERO;
            BigDecimal dayWithdraw = BigDecimal.ZERO;
            for (SavingsTransaction tx : entry.getValue()) {
                if ("WITHDRAWAL".equals(tx.getTransactionType())) {
                    dayWithdraw = dayWithdraw.add(tx.getAmount());
                    running = running.subtract(tx.getAmount());
                } else {
                    dayContrib = dayContrib.add(tx.getAmount());
                    running = running.add(tx.getAmount());
                }
            }
            if (running.compareTo(BigDecimal.ZERO) < 0) {
                running = BigDecimal.ZERO;
            }
            totalContrib = totalContrib.add(dayContrib);
            totalWithdraw = totalWithdraw.add(dayWithdraw);

            timeline.add(SavingsPoint.builder()
                    .date(entry.getKey())
                    .label(entry.getKey().format(DAY_FMT))
                    .contributions(dayContrib)
                    .withdrawals(dayWithdraw)
                    .cumulativeBalance(running)
                    .build());
        }

        SavingsListResponse goals = savingsService.listGoals(userEmail);

        return SavingsTrendsResponse.builder()
                .totalContributions(totalContrib)
                .totalWithdrawals(totalWithdraw)
                .currentTotalSaved(running)
                .timeline(timeline)
                .goals(goals.getItems())
                .build();
    }

    @Transactional(readOnly = true)
    public MemberComparisonResponse getMemberComparison(String userEmail, Long familyId) {
        List<FamilySummaryResponse> myFamilies = familyService.listMyFamilies(userEmail);
        if (myFamilies.isEmpty()) {
            return MemberComparisonResponse.builder()
                    .hasFamily(false)
                    .availableFamilies(List.of())
                    .combinedSharedExpenses(BigDecimal.ZERO)
                    .members(List.of())
                    .sharedBudgets(List.of())
                    .build();
        }

        Long targetFamilyId = familyId != null ? familyId : myFamilies.get(0).getId();
        // Enforces active membership inside FamilyService (throws AccessDeniedException if unauthorized)
        FamilyDetailResponse detail = familyService.getFamilyDetail(userEmail, targetFamilyId);

        BigDecimal combined = detail.getFamilySharedSummary().getCombinedSharedExpenses();
        List<MemberShare> shares = detail.getFamilySharedSummary().getMemberSpending().stream()
                .map(ms -> {
                    BigDecimal pct = combined.compareTo(BigDecimal.ZERO) > 0
                            ? ms.getSharedSpent().multiply(ONE_HUNDRED).divide(combined, 2, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO;
                    return MemberShare.builder()
                            .userId(ms.getUserId())
                            .memberName(ms.getMemberName())
                            .sharedSpent(ms.getSharedSpent())
                            .transactionCount(ms.getTransactionCount())
                            .sharePercentage(pct)
                            .build();
                })
                .toList();

        return MemberComparisonResponse.builder()
                .hasFamily(true)
                .familyId(detail.getId())
                .familyName(detail.getFamilyName())
                .availableFamilies(myFamilies)
                .combinedSharedExpenses(combined)
                .members(shares)
                .sharedBudgets(detail.getFamilySharedSummary().getSharedBudgets())
                .build();
    }

    @Transactional(readOnly = true)
    public CustomRangeReportResponse getCustomRangeReport(
            String userEmail,
            LocalDate startDate,
            LocalDate endDate,
            String period,
            String reportType) {
        String effectivePeriod = (startDate != null && endDate != null && (period == null || period.isBlank()))
                ? "CUSTOM"
                : period;
        String resolvedReportType = ledgerSupport.trimToNull(reportType);
        if (resolvedReportType == null) {
            resolvedReportType = "OVERVIEW";
        }

        AnalyticsSummaryResponse summary = getSummary(userEmail, effectivePeriod, startDate, endDate);
        CashflowSeriesResponse cashflow = getIncomeVsExpenses(userEmail, effectivePeriod, startDate, endDate);
        CategoryBreakdownResponse categories = getCategorySpending(userEmail, effectivePeriod, startDate, endDate);
        List<com.expensetracker.dto.BudgetResponse> budgets = budgetService.list(userEmail, null).getItems();

        return CustomRangeReportResponse.builder()
                .reportType(resolvedReportType.toUpperCase(Locale.ROOT))
                .summary(summary)
                .incomeVsExpenses(cashflow)
                .categorySpending(categories)
                .budgetPerformance(budgets)
                .build();
    }

    private DateWindow resolveWindow(String rawPeriod, LocalDate startDate, LocalDate endDate) {
        String trimmedPeriod = ledgerSupport.trimToNull(rawPeriod);
        String period = trimmedPeriod == null
                ? "MONTHLY"
                : LedgerConstants.normalizeAllowedValue(trimmedPeriod, SUPPORTED_PERIODS)
                        .orElseThrow(() -> new InvalidInputException(
                                "Invalid period. Use DAILY, WEEKLY, MONTHLY, YEARLY, or CUSTOM."));

        LocalDate today = LocalDate.now();
        LocalDate start;
        LocalDate end;

        if (startDate != null || endDate != null) {
            if (startDate == null || endDate == null) {
                throw new InvalidInputException("Both startDate and endDate must be provided for custom dates.");
            }
            ledgerSupport.validateDateRange(startDate, endDate);
            start = startDate;
            end = endDate;
            if (trimmedPeriod == null) {
                period = "CUSTOM";
            }
        } else {
            switch (period) {
                case "DAILY" -> {
                    start = today.minusDays(6);
                    end = today;
                }
                case "WEEKLY" -> {
                    start = today.minusWeeks(7).with(java.time.DayOfWeek.MONDAY);
                    end = today;
                }
                case "YEARLY" -> {
                    start = today.withDayOfYear(1);
                    end = today.withMonth(12).withDayOfMonth(31);
                }
                case "CUSTOM", "MONTHLY" -> {
                    start = today.withDayOfMonth(1);
                    end = today.withDayOfMonth(today.lengthOfMonth());
                }
                default -> {
                    start = today.withDayOfMonth(1);
                    end = today.withDayOfMonth(today.lengthOfMonth());
                }
            }
        }

        long spanDays = ChronoUnit.DAYS.between(start, end) + 1;
        LocalDate prevEnd = start.minusDays(1);
        LocalDate prevStart = prevEnd.minusDays(spanDays - 1);

        return new DateWindow(period, start, end, prevStart, prevEnd);
    }

    private List<CashflowPoint> buildSeriesBuckets(
            DateWindow window, List<Expense> expenses, List<Income> incomes) {
        long spanDays = ChronoUnit.DAYS.between(window.start(), window.end()) + 1;
        List<CashflowPoint> points = new ArrayList<>();

        if ("DAILY".equals(window.period()) || spanDays <= 14) {
            for (LocalDate d = window.start(); !d.isAfter(window.end()); d = d.plusDays(1)) {
                final LocalDate day = d;
                BigDecimal inc = incomes.stream()
                        .filter(i -> day.equals(i.getIncomeDate()))
                        .map(Income::getAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal exp = expenses.stream()
                        .filter(e -> day.equals(e.getTransactionDate()))
                        .map(Expense::getAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                points.add(CashflowPoint.builder()
                        .label(day.format(DAY_FMT))
                        .periodStart(day)
                        .periodEnd(day)
                        .income(inc)
                        .expenses(exp)
                        .net(inc.subtract(exp))
                        .build());
            }
            return points;
        }

        if ("WEEKLY".equals(window.period()) || spanDays <= 62) {
            LocalDate cursor = window.start();
            while (!cursor.isAfter(window.end())) {
                LocalDate bucketEnd = cursor.plusDays(6);
                if (bucketEnd.isAfter(window.end())) {
                    bucketEnd = window.end();
                }
                final LocalDate bs = cursor;
                final LocalDate be = bucketEnd;
                BigDecimal inc = incomes.stream()
                        .filter(i -> !i.getIncomeDate().isBefore(bs) && !i.getIncomeDate().isAfter(be))
                        .map(Income::getAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal exp = expenses.stream()
                        .filter(e -> !e.getTransactionDate().isBefore(bs) && !e.getTransactionDate().isAfter(be))
                        .map(Expense::getAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                points.add(CashflowPoint.builder()
                        .label(bs.format(DAY_FMT))
                        .periodStart(bs)
                        .periodEnd(be)
                        .income(inc)
                        .expenses(exp)
                        .net(inc.subtract(exp))
                        .build());
                cursor = bucketEnd.plusDays(1);
            }
            return points;
        }

        YearMonth ym = YearMonth.from(window.start());
        YearMonth endYm = YearMonth.from(window.end());
        while (!ym.isAfter(endYm)) {
            LocalDate ms = ym.atDay(1).isBefore(window.start()) ? window.start() : ym.atDay(1);
            LocalDate me = ym.atEndOfMonth().isAfter(window.end()) ? window.end() : ym.atEndOfMonth();
            BigDecimal inc = incomes.stream()
                    .filter(i -> !i.getIncomeDate().isBefore(ms) && !i.getIncomeDate().isAfter(me))
                    .map(Income::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal exp = expenses.stream()
                    .filter(e -> !e.getTransactionDate().isBefore(ms) && !e.getTransactionDate().isAfter(me))
                    .map(Expense::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            points.add(CashflowPoint.builder()
                    .label(ym.atDay(1).format(MONTH_FMT))
                    .periodStart(ms)
                    .periodEnd(me)
                    .income(inc)
                    .expenses(exp)
                    .net(inc.subtract(exp))
                    .build());
            ym = ym.plusMonths(1);
        }
        return points;
    }

    private BigDecimal sumExpenses(List<Expense> list) {
        return list.stream().map(Expense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal sumIncomes(List<Income> list) {
        return list.stream().map(Income::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private record DateWindow(
            String period,
            LocalDate start,
            LocalDate end,
            LocalDate prevStart,
            LocalDate prevEnd) {
    }
}
