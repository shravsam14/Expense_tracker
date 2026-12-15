package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

/**
 * Safe public representation of an authenticated user.
 */
@Getter
@Builder
public class UserResponse {

    private final Long id;
    private final String fullName;
    private final String email;
    private final Instant createdAt;
}
