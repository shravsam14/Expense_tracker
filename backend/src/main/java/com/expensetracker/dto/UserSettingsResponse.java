package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UserSettingsResponse {

    private final String preferredTheme;
    private final String preferredCurrency;
    private final NotificationPreferencesDto notificationPreferences;
}
