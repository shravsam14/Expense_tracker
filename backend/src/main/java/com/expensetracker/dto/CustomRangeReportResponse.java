package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class CustomRangeReportResponse {

    private final String reportType;
    private final AnalyticsSummaryResponse summary;
    private final CashflowSeriesResponse incomeVsExpenses;
    private final CategoryBreakdownResponse categorySpending;
    private final List<BudgetResponse> budgetPerformance;
}
