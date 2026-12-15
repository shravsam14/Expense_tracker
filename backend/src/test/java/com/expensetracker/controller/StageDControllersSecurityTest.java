package com.expensetracker.controller;

import com.expensetracker.config.CorsConfig;
import com.expensetracker.config.SecurityConfig;
import com.expensetracker.dto.NotificationListResponse;
import com.expensetracker.dto.NotificationPreferencesDto;
import com.expensetracker.dto.UserSettingsResponse;
import com.expensetracker.security.CustomUserDetailsService;
import com.expensetracker.security.JwtAuthenticationFilter;
import com.expensetracker.security.JwtService;
import com.expensetracker.service.FamilyService;
import com.expensetracker.service.NotificationService;
import com.expensetracker.service.PlannerService;
import com.expensetracker.service.SettingsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        FamilyController.class,
        PlannerController.class,
        NotificationController.class,
        SettingsController.class
})
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = {
        "app.jwt.secret=TestJwtSecretKeyForExpenseTrackerAtLeast32BytesLong!!",
        "app.cors.allowed-origins=http://localhost:5173"
})
class StageDControllersSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;

    @MockitoBean private FamilyService familyService;
    @MockitoBean private PlannerService plannerService;
    @MockitoBean private NotificationService notificationService;
    @MockitoBean private SettingsService settingsService;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    private String issueTokenFor(String email) {
        com.expensetracker.entity.User entity = com.expensetracker.entity.User.builder()
                .id(1L).fullName("Alex").email(email).build();
        when(customUserDetailsService.loadUserByUsername(email))
                .thenReturn(new User(email, "hashed", Collections.emptyList()));
        return jwtService.generateToken(entity, false);
    }

    @Test
    void unauthenticatedRequestsToStageDEndpointsReturn401() throws Exception {
        mockMvc.perform(get("/api/family")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/family/invitations/1/reject")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/family/1/leave")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/family/1/transfer-ownership")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/family/1")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/family/1/members/1/photo")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/planner")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/settings")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/settings/profile/photo")).andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedAccessAndForbiddenChecksWork() throws Exception {
        String token = issueTokenFor("alex@example.com");

        when(familyService.getFamilyDetail("alex@example.com", 777L))
                .thenThrow(new AccessDeniedException("You do not have access to this family group."));

        mockMvc.perform(get("/api/family/777").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("You do not have access to this family group."));

        when(notificationService.listUnread("alex@example.com"))
                .thenReturn(NotificationListResponse.builder().items(List.of()).unreadCount(0).build());

        mockMvc.perform(get("/api/notifications/unread").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        when(settingsService.getSettings("alex@example.com"))
                .thenReturn(UserSettingsResponse.builder()
                        .preferredTheme("dark")
                        .preferredCurrency("INR")
                        .notificationPreferences(new NotificationPreferencesDto())
                        .build());

        mockMvc.perform(get("/api/settings").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferredTheme").value("dark"))
                .andExpect(jsonPath("$.preferredCurrency").value("INR"));

        mockMvc.perform(put("/api/settings/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "",
                                  "newPassword": "short"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.currentPassword").exists())
                .andExpect(jsonPath("$.validationErrors.newPassword").exists());
    }
}
