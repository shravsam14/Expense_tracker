package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

/**
 * Savings goals listing with summary totals across active and completed goals.
 */
@Getter
@Builder
public class SavingsListResponse {

    private final List<SavingsGoalResponse> items;
    private final int totalCount;
    private final BigDecimal totalActiveSaved;
    private final BigDecimal totalTargetAmount;
    private final long activeCount;
    private final long completedCount;
    private final long pausedCount;
}
