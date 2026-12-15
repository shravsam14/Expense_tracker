package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class NotificationListResponse {

    private final List<NotificationResponse> items;
    private final long unreadCount;
}
