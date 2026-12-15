package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

/**
 * Filtered expense listing with server-computed monetary summaries.
 */
@Getter
@Builder
public class ExpenseListResponse {

    private final List<ExpenseResponse> items;
    private final int totalCount;
    private final BigDecimal filteredTotal;
    private final BigDecimal overallTotal;
}
