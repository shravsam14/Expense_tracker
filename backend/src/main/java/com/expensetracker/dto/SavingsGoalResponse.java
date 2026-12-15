package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public savings goal representation with progress and remaining metrics.
 */
@Getter
@Builder
public class SavingsGoalResponse {

    private final Long id;
    private final String goalName;
    private final BigDecimal targetAmount;
    private final BigDecimal currentAmount;
    private final BigDecimal remainingAmount;
    private final BigDecimal progressPercentage;
    private final LocalDate targetDate;
    private final String description;
    private final String status;
    private final Instant createdAt;
    private final Instant updatedAt;
}
