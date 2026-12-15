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
 * Request payload for creating or updating a weekly or monthly budget.
 */
@Getter
@Setter
public class BudgetRequest {

    @NotBlank(message = "Budget name is required.")
    @Size(max = 120, message = "Budget name must not exceed 120 characters.")
    private String name;

    @NotNull(message = "Budget limit is required.")
    @DecimalMin(value = "0.01", message = "Budget limit must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Budget limit must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal amountLimit;

    @NotBlank(message = "Budget period is required.")
    private String period;

    @Size(max = 40, message = "Category must not exceed 40 characters.")
    private String category;

    @NotNull(message = "Start date is required.")
    private LocalDate startDate;

    private LocalDate endDate;

    private boolean shared;
}
