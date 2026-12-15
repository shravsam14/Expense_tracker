package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

/**
 * Authentication response containing a JWT access token and user details.
 */
@Getter
@Builder
public class AuthResponse {

    private final String token;
    private final String tokenType;
    private final long expiresIn;
    private final UserResponse user;
}
