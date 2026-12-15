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
 * Request payload for creating or updating an income record.
 */
@Getter
@Setter
public class IncomeRequest {

    @NotNull(message = "Amount is required.")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Amount must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal amount;

    @NotBlank(message = "Category is required.")
    @Size(max = 40, message = "Category must not exceed 40 characters.")
    private String category;

    @NotBlank(message = "Description is required.")
    @Size(max = 255, message = "Description must not exceed 255 characters.")
    private String description;

    @NotNull(message = "Income date is required.")
    private LocalDate incomeDate;

    @Size(max = 100, message = "Source name must not exceed 100 characters.")
    private String sourceName;
}
