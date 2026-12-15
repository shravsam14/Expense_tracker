package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
public class SavingsTrendsResponse {

    private final BigDecimal totalContributions;
    private final BigDecimal totalWithdrawals;
    private final BigDecimal currentTotalSaved;
    private final List<SavingsPoint> timeline;
    private final List<SavingsGoalResponse> goals;

    @Getter
    @Builder
    public static class SavingsPoint {
        private final LocalDate date;
        private final String label;
        private final BigDecimal contributions;
        private final BigDecimal withdrawals;
        private final BigDecimal cumulativeBalance;
    }
}
