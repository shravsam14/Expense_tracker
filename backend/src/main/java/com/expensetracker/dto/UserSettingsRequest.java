package com.expensetracker.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserSettingsRequest {

    @NotBlank(message = "Preferred theme is required.")
    private String preferredTheme;

    @NotBlank(message = "Preferred currency is required.")
    private String preferredCurrency;

    private NotificationPreferencesDto notificationPreferences;
}
