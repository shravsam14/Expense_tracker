package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Builder
public class UpcomingPaymentResponse {

    private final Long id;
    private final String sourceType; // LOAN_EMI or PLANNER
    private final String title;
    private final String category;
    private final BigDecimal amount;
    private final LocalDate dueDate;
    private final long daysUntilDue;
    private final String status;
}
