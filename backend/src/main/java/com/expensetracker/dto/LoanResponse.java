package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Public representation of a user loan with computed repayment metrics.
 */
@Getter
@Builder
public class LoanResponse {

    private final Long id;
    private final String loanName;
    private final BigDecimal principalAmount;
    private final BigDecimal outstandingAmount;
    private final BigDecimal totalPaid;
    private final BigDecimal interestRate;
    private final Integer durationMonths;
    private final BigDecimal monthlyEmi;
    private final int remainingInstallments;
    private final long paidInstallmentsCount;
    private final LocalDate startDate;
    private final LocalDate nextDueDate;
    private final String status;
    private final Instant createdAt;
    private final Instant updatedAt;
}
