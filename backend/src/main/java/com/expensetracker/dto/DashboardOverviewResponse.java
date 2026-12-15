package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Aggregated financial overview computed strictly from persisted user records.
 */
@Getter
@Builder
public class DashboardOverviewResponse {

    private final BigDecimal totalIncome;
    private final BigDecimal totalExpenses;
    private final BigDecimal netCashflow;
    private final BigDecimal calculatedBalance;
    private final String balanceLabel;
    private final String balanceFormula;

    private final BigDecimal todayExpenses;
    private final BigDecimal currentMonthExpenses;
    private final BigDecimal currentMonthIncome;
    private final BigDecimal previousMonthExpenses;
    private final BigDecimal previousMonthIncome;
    private final BigDecimal expenseMomChangePercent;
    private final BigDecimal incomeMomChangePercent;

    private final BigDecimal totalActiveSavings;
    private final BigDecimal totalSavingsTarget;
    private final long activeSavingsGoalsCount;

    private final BigDecimal totalOutstandingLoans;
    private final BigDecimal monthlyEmiCommitment;
    private final BigDecimal totalEmiPaid;
    private final long activeLoansCount;

    private final BigDecimal overallBudgetLimit;
    private final BigDecimal overallBudgetSpent;
    private final BigDecimal overallBudgetUsagePercent;
    private final long approachingBudgetsCount;
    private final long exceededBudgetsCount;

    private final LocalDate currentMonthStart;
    private final LocalDate currentMonthEnd;
    private final boolean hasAnyRecords;
    private final List<String> observations;
}
