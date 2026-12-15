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
 * Request payload for creating or updating a savings goal.
 */
@Getter
@Setter
public class SavingsGoalRequest {

    @NotBlank(message = "Goal name is required.")
    @Size(max = 120, message = "Goal name must not exceed 120 characters.")
    private String goalName;

    @NotNull(message = "Target amount is required.")
    @DecimalMin(value = "0.01", message = "Target amount must be greater than zero.")
    @Digits(integer = 10, fraction = 2, message = "Target amount must have at most 10 integer digits and 2 decimal places.")
    private BigDecimal targetAmount;

    @NotNull(message = "Target date is required.")
    private LocalDate targetDate;

    @Size(max = 255, message = "Description must not exceed 255 characters.")
    private String description;

    private String status;
}
