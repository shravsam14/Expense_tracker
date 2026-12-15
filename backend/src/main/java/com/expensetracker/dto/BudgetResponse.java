package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public budget representation enriched with actual Stage B expense calculations.
 */
@Getter
@Builder
public class BudgetResponse {

    private final Long id;
    private final String name;
    private final BigDecimal amountLimit;
    private final String period;
    private final String category;
    private final boolean overall;
    private final boolean shared;
    private final LocalDate startDate;
    private final LocalDate endDate;
    private final BigDecimal spentAmount;
    private final BigDecimal remainingAmount;
    private final BigDecimal overBudgetAmount;
    private final BigDecimal percentageUsed;
    private final String alertStatus;
    private final Instant createdAt;
    private final Instant updatedAt;
}
