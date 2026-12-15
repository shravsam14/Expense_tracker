package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public DTO for a savings contribution or withdrawal entry.
 */
@Getter
@Builder
public class SavingsTransactionResponse {

    private final Long id;
    private final Long goalId;
    private final BigDecimal amount;
    private final String transactionType;
    private final LocalDate transactionDate;
    private final String description;
    private final Instant createdAt;
}
