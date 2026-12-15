package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Getter
@Builder
public class PlannedTransactionResponse {

    private final Long id;
    private final String title;
    private final BigDecimal amount;
    private final String transactionType;
    private final String category;
    private final LocalDate plannedDate;
    private final String description;
    private final String status;
    private final Instant createdAt;
    private final Instant updatedAt;
}
