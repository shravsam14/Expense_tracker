package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public DTO representation of a persisted expense transaction.
 */
@Getter
@Builder
public class ExpenseResponse {

    private final Long id;
    private final BigDecimal amount;
    private final String category;
    private final String description;
    private final LocalDate transactionDate;
    private final String paymentMethod;
    private final String personName;
    private final boolean shared;
    private final Instant createdAt;
    private final Instant updatedAt;
}
