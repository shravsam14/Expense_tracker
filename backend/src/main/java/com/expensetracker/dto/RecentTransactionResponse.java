package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Getter
@Builder
public class RecentTransactionResponse {

    private final Long id;
    private final String type; // EXPENSE or INCOME
    private final String title;
    private final String category;
    private final BigDecimal amount;
    private final LocalDate date;
    private final String paymentMethodOrSource;
    private final boolean shared;
    private final Instant createdAt;
}
