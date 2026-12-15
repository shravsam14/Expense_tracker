package com.expensetracker.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreferencesDto {

    @Builder.Default
    private boolean budgetAlerts = true;

    @Builder.Default
    private boolean emiReminders = true;

    @Builder.Default
    private boolean billReminders = true;

    @Builder.Default
    private boolean savingsMilestones = true;
}
