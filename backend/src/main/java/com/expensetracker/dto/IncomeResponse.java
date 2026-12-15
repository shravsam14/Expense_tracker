package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public DTO representation of a persisted income transaction.
 */
@Getter
@Builder
public class IncomeResponse {

    private final Long id;
    private final BigDecimal amount;
    private final String category;
    private final String description;
    private final LocalDate incomeDate;
    private final String sourceName;
    private final Instant createdAt;
    private final Instant updatedAt;
}
