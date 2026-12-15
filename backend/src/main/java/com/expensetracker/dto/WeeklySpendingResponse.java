package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
public class WeeklySpendingResponse {

    private final LocalDate startDate;
    private final LocalDate endDate;
    private final BigDecimal weeklyTotal;
    private final BigDecimal averageDailySpend;
    private final List<DailyPoint> days;

    @Getter
    @Builder
    public static class DailyPoint {
        private final LocalDate date;
        private final String dayLabel;
        private final BigDecimal amount;
        private final int transactionCount;
    }
}
