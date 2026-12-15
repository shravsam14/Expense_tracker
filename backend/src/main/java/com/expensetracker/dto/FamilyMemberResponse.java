package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class FamilyMemberResponse {

    private final Long memberId;
    private final Long userId;
    private final String fullName;
    private final String displayName;
    private final String email;
    private final String avatarUrl;
    private final String role;
    private final String invitationStatus;
    private final Instant joinedAt;
}
