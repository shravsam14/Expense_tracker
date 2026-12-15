package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Builder
public class MonthlyTrendsResponse {

    private final List<MonthPoint> months;
    private final List<BudgetResponse> budgetPerformance;

    @Getter
    @Builder
    public static class MonthPoint {
        private final String monthKey;
        private final String monthLabel;
        private final BigDecimal income;
        private final BigDecimal expenses;
        private final BigDecimal net;
    }
}
