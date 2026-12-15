package com.expensetracker.controller;

import com.expensetracker.config.CorsConfig;
import com.expensetracker.config.SecurityConfig;
import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.EmiPaymentResponse;
import com.expensetracker.dto.SavingsGoalResponse;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.security.CustomUserDetailsService;
import com.expensetracker.security.JwtAuthenticationFilter;
import com.expensetracker.security.JwtService;
import com.expensetracker.service.BudgetService;
import com.expensetracker.service.LoanService;
import com.expensetracker.service.SavingsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {BudgetController.class, SavingsController.class, LoanController.class})
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = {
        "app.jwt.secret=TestJwtSecretKeyForExpenseTrackerAtLeast32BytesLong!!",
        "app.cors.allowed-origins=http://localhost:5173"
})
class PlanningControllersSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private BudgetService budgetService;

    @MockitoBean
    private SavingsService savingsService;

    @MockitoBean
    private LoanService loanService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    private String issueTokenFor(String email) {
        com.expensetracker.entity.User entity = com.expensetracker.entity.User.builder()
                .id(1L)
                .fullName("Alex Morgan")
                .email(email)
                .build();
        when(customUserDetailsService.loadUserByUsername(email))
                .thenReturn(new User(email, "hashed", Collections.emptyList()));
        return jwtService.generateToken(entity, false);
    }

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/budgets")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/savings")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/loans")).andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedBudgetListAndSavingsGoalCreationWork() throws Exception {
        String token = issueTokenFor("alex@example.com");

        when(budgetService.list("alex@example.com", null)).thenReturn(
                BudgetListResponse.builder()
                        .items(List.of())
                        .totalCount(0)
                        .overallBudgetLimit(BigDecimal.ZERO)
                        .categoryBudgetLimit(BigDecimal.ZERO)
                        .deduplicatedSpent(BigDecimal.ZERO)
                        .approachingCount(0)
                        .exceededCount(0)
                        .build());

        mockMvc.perform(get("/api/budgets").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount").value(0));

        when(savingsService.createGoal(eq("alex@example.com"), any())).thenReturn(
                SavingsGoalResponse.builder()
                        .id(3L)
                        .goalName("Emergency Fund")
                        .targetAmount(new BigDecimal("50000.00"))
                        .currentAmount(BigDecimal.ZERO)
                        .remainingAmount(new BigDecimal("50000.00"))
                        .progressPercentage(BigDecimal.ZERO)
                        .targetDate(LocalDate.of(2027, 6, 1))
                        .status("ACTIVE")
                        .build());

        mockMvc.perform(post("/api/savings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "goalName": "Emergency Fund",
                                  "targetAmount": 50000.00,
                                  "targetDate": "2027-06-01"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(3))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void loanPaymentValidationAndCrossUserIsolationWork() throws Exception {
        String token = issueTokenFor("alex@example.com");

        mockMvc.perform(post("/api/loans/4/payments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amountPaid": -100.00
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.amountPaid").exists())
                .andExpect(jsonPath("$.validationErrors.paymentDate").exists());

        when(loanService.recordPayment(eq("alex@example.com"), eq(4L), any()))
                .thenReturn(EmiPaymentResponse.builder()
                        .id(12L)
                        .loanId(4L)
                        .amountPaid(new BigDecimal("4500.00"))
                        .paymentDate(LocalDate.of(2026, 12, 4))
                        .paymentStatus("PAID")
                        .build());

        mockMvc.perform(post("/api/loans/4/payments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amountPaid": 4500.00,
                                  "paymentDate": "2026-12-04",
                                  "notes": "Confirmed EMI"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));

        when(budgetService.getById("alex@example.com", 888L))
                .thenThrow(new ResourceNotFoundException("Budget record not found."));

        mockMvc.perform(get("/api/budgets/888")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }
}
