package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class NotificationResponse {

    private final Long id;
    private final String title;
    private final String message;
    private final String notificationType;
    private final Long relatedEntityId;
    private final boolean read;
    private final Instant createdAt;
}
