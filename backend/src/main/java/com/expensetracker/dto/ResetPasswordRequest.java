package com.expensetracker.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Request payload for completing a single-use password reset ({@code POST /api/auth/reset-password}).
 */
@Getter
@Setter
public class ResetPasswordRequest {

    @NotBlank(message = "Password reset token is required.")
    @Size(max = 256, message = "Invalid password reset token format.")
    private String token;

    @NotBlank(message = "New password is required.")
    @Size(min = 8, max = 72, message = "New password must be between 8 and 72 characters.")
    private String newPassword;

    @NotBlank(message = "Please confirm your new password.")
    private String confirmPassword;
}
