package com.expensetracker.controller;

import com.expensetracker.config.CorsConfig;
import com.expensetracker.config.SecurityConfig;
import com.expensetracker.dto.AnalyticsSummaryResponse;
import com.expensetracker.dto.DashboardOverviewResponse;
import com.expensetracker.security.CustomUserDetailsService;
import com.expensetracker.security.JwtAuthenticationFilter;
import com.expensetracker.security.JwtService;
import com.expensetracker.service.AnalyticsService;
import com.expensetracker.service.DashboardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {DashboardController.class, AnalyticsController.class})
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = {
        "app.jwt.secret=TestJwtSecretKeyForExpenseTrackerAtLeast32BytesLong!!",
        "app.cors.allowed-origins=http://localhost:5173"
})
class StageEControllersSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;

    @MockitoBean private DashboardService dashboardService;
    @MockitoBean private AnalyticsService analyticsService;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    private String issueTokenFor(String email) {
        com.expensetracker.entity.User entity = com.expensetracker.entity.User.builder()
                .id(1L).fullName("Alex").email(email).build();
        when(customUserDetailsService.loadUserByUsername(email))
                .thenReturn(new User(email, "hashed", Collections.emptyList()));
        return jwtService.generateToken(entity, false);
    }

    @Test
    void unauthenticatedRequestsToDashboardAndAnalyticsReturn401() throws Exception {
        mockMvc.perform(get("/api/dashboard/overview")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/analytics/summary")).andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedDashboardAndAnalyticsEndpointsWorkAndEnforceFamilyAuth() throws Exception {
        String token = issueTokenFor("alex@example.com");

        when(dashboardService.getOverview("alex@example.com")).thenReturn(
                DashboardOverviewResponse.builder()
                        .totalIncome(new BigDecimal("10000.00"))
                        .totalExpenses(new BigDecimal("3000.00"))
                        .calculatedBalance(new BigDecimal("7000.00"))
                        .balanceLabel("Application-Calculated Balance")
                        .observations(List.of())
                        .build());

        mockMvc.perform(get("/api/dashboard/overview").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.calculatedBalance").value(7000.00))
                .andExpect(jsonPath("$.balanceLabel").value("Application-Calculated Balance"));

        when(analyticsService.getSummary(eq("alex@example.com"), any(), any(), any())).thenReturn(
                AnalyticsSummaryResponse.builder()
                        .period("MONTHLY")
                        .totalIncome(new BigDecimal("10000.00"))
                        .totalExpenses(new BigDecimal("3000.00"))
                        .netCashflow(new BigDecimal("7000.00"))
                        .savingsRatePercent(new BigDecimal("70.00"))
                        .build());

        mockMvc.perform(get("/api/analytics/summary?period=MONTHLY")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.savingsRatePercent").value(70.00));

        when(analyticsService.getMemberComparison("alex@example.com", 555L))
                .thenThrow(new AccessDeniedException("Forbidden"));

        mockMvc.perform(get("/api/analytics/member-comparison?familyId=555")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }
}
