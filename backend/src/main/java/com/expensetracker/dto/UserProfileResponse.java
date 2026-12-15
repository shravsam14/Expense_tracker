package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class UserProfileResponse {

    private final Long id;
    private final String fullName;
    private final String displayName;
    private final String email;
    private final String profilePhotoUrl;
    private final Instant createdAt;
}
