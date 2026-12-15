package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

/**
 * Result of validating a password reset token prior to password submission.
 */
@Getter
@Builder
public class ResetTokenValidationResponse {

    private final boolean valid;
    private final String message;
}
