package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Builder
public class AnalyticsSummaryResponse {

    private final String period;
    private final LocalDate startDate;
    private final LocalDate endDate;
    private final LocalDate previousStartDate;
    private final LocalDate previousEndDate;

    private final BigDecimal totalIncome;
    private final BigDecimal totalExpenses;
    private final BigDecimal netCashflow;
    private final BigDecimal savingsRatePercent;

    private final BigDecimal previousIncome;
    private final BigDecimal previousExpenses;
    private final BigDecimal incomeChangePercent;
    private final BigDecimal expenseChangePercent;

    private final int expenseCount;
    private final int incomeCount;
}
