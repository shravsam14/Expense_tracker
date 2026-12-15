package com.expensetracker.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request payload for recording a user-confirmed EMI payment.
 */
@Getter
@Setter
public class EmiPaymentRequest {

    @NotNull(message = "Payment amount is required.")
    @DecimalMin(value = "0.01", message = "Payment amount must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Payment amount must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal amountPaid;

    @NotNull(message = "Payment date is required.")
    private LocalDate paymentDate;

    @Size(max = 255, message = "Notes must not exceed 255 characters.")
    private String notes;
}
