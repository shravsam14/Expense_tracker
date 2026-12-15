package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

/**
 * Filtered income listing with server-computed overall and monthly totals.
 */
@Getter
@Builder
public class IncomeListResponse {

    private final List<IncomeResponse> items;
    private final int totalCount;
    private final BigDecimal filteredTotal;
    private final BigDecimal overallTotal;
    private final BigDecimal currentMonthTotal;
}
