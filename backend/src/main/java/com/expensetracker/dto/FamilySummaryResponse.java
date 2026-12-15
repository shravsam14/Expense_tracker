package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class FamilySummaryResponse {

    private final Long id;
    private final String familyName;
    private final String myRole;
    private final int memberCount;
    private final Instant createdAt;
}
