package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

/**
 * Budget list response with deduplicated spending summary to prevent double-counting overlapping budgets.
 */
@Getter
@Builder
public class BudgetListResponse {

    private final List<BudgetResponse> items;
    private final int totalCount;
    private final BigDecimal overallBudgetLimit;
    private final BigDecimal categoryBudgetLimit;
    private final BigDecimal deduplicatedSpent;
    private final long approachingCount;
    private final long exceededCount;
}
