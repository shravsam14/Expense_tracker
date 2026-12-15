package com.expensetracker.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request payload for recording a savings contribution or withdrawal.
 */
@Getter
@Setter
public class SavingsTransactionRequest {

    @NotNull(message = "Amount is required.")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Amount must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal amount;

    @NotBlank(message = "Transaction type is required.")
    private String transactionType;

    @NotNull(message = "Transaction date is required.")
    private LocalDate transactionDate;

    @Size(max = 255, message = "Description must not exceed 255 characters.")
    private String description;
}
