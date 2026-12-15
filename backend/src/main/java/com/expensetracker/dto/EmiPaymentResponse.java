package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public DTO for a persisted EMI payment record.
 */
@Getter
@Builder
public class EmiPaymentResponse {

    private final Long id;
    private final Long loanId;
    private final BigDecimal amountPaid;
    private final LocalDate paymentDate;
    private final String paymentStatus;
    private final String notes;
    private final Instant createdAt;
}
