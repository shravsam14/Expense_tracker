package com.expensetracker.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class FamilyInvitationResponse {

    private final Long id;
    private final Long familyId;
    private final String familyName;
    private final String invitedEmail;
    private final String invitedByName;
    private final String role;
    private final String status;
    private final Instant expiresAt;
    private final Instant createdAt;
    /** Returned once upon creation to allow sharing; never persisted in plaintext or logged. */
    private final String invitationToken;
}
