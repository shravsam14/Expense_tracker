package com.expensetracker.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request payload for creating or updating a loan and its EMI schedule.
 */
@Getter
@Setter
public class LoanRequest {

    @NotBlank(message = "Loan name is required.")
    @Size(max = 120, message = "Loan name must not exceed 120 characters.")
    private String loanName;

    @NotNull(message = "Principal amount is required.")
    @DecimalMin(value = "0.01", message = "Principal amount must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Principal amount must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal principalAmount;

    @DecimalMin(value = "0.00", message = "Outstanding amount cannot be negative.")
    @Digits(integer = 10, fraction = 2, message = "Outstanding amount must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal outstandingAmount;

    @NotNull(message = "Interest rate is required.")
    @DecimalMin(value = "0.00", message = "Interest rate cannot be negative.")
    @DecimalMax(value = "100.00", message = "Interest rate cannot exceed 100%.")
    @Digits(integer = 3, fraction = 2, message = "Interest rate must have at most 3 integer digits and 2 decimal places.")
    private BigDecimal interestRate;

    @NotNull(message = "Duration in months is required.")
    @Min(value = 1, message = "Duration must be at least 1 month.")
    private Integer durationMonths;

    @NotNull(message = "Monthly EMI is required.")
    @DecimalMin(value = "0.01", message = "Monthly EMI must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Monthly EMI must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal monthlyEmi;

    @NotNull(message = "Start date is required.")
    private LocalDate startDate;

    private LocalDate nextDueDate;

    private String status;
}
