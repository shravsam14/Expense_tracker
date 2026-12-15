package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
public class CashflowSeriesResponse {

    private final String period;
    private final LocalDate startDate;
    private final LocalDate endDate;
    private final List<CashflowPoint> points;

    @Getter
    @Builder
    public static class CashflowPoint {
        private final String label;
        private final LocalDate periodStart;
        private final LocalDate periodEnd;
        private final BigDecimal income;
        private final BigDecimal expenses;
        private final BigDecimal net;
    }
}
