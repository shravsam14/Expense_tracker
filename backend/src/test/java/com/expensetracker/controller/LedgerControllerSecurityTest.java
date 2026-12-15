package com.expensetracker.controller;

import com.expensetracker.config.CorsConfig;
import com.expensetracker.config.SecurityConfig;
import com.expensetracker.dto.ExpenseListResponse;
import com.expensetracker.dto.ExpenseResponse;
import com.expensetracker.dto.IncomeListResponse;
import com.expensetracker.dto.IncomeResponse;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.security.CustomUserDetailsService;
import com.expensetracker.security.JwtAuthenticationFilter;
import com.expensetracker.security.JwtService;
import com.expensetracker.service.ExpenseService;
import com.expensetracker.service.IncomeService;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {ExpenseController.class, IncomeController.class})
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = {
        "app.jwt.secret=TestJwtSecretKeyForExpenseTrackerAtLeast32BytesLong!!",
        "app.cors.allowed-origins=http://localhost:5173"
})
class LedgerControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ExpenseService expenseService;

    @MockitoBean
    private IncomeService incomeService;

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
    void unauthenticatedRequestsToExpensesAndIncomesReturn401() throws Exception {
        mockMvc.perform(get("/api/expenses"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/incomes"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createExpenseRejectsNegativeAmountAndMissingFields() throws Exception {
        String token = issueTokenFor("alex@example.com");

        mockMvc.perform(post("/api/expenses")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amount": -25.00,
                                  "category": "",
                                  "description": "",
                                  "paymentMethod": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.amount").exists())
                .andExpect(jsonPath("$.validationErrors.category").exists())
                .andExpect(jsonPath("$.validationErrors.description").exists())
                .andExpect(jsonPath("$.validationErrors.transactionDate").exists())
                .andExpect(jsonPath("$.validationErrors.paymentMethod").exists());
    }

    @Test
    void createAndListExpensesWorkWithJwt() throws Exception {
        String token = issueTokenFor("alex@example.com");
        ExpenseResponse created = ExpenseResponse.builder()
                .id(10L)
                .amount(new BigDecimal("320.00"))
                .category("Groceries")
                .description("Fresh produce")
                .transactionDate(LocalDate.of(2026, 12, 4))
                .paymentMethod("UPI")
                .build();

        when(expenseService.create(eq("alex@example.com"), any())).thenReturn(created);
        when(expenseService.list(eq("alex@example.com"), any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(ExpenseListResponse.builder()
                        .items(List.of(created))
                        .totalCount(1)
                        .filteredTotal(new BigDecimal("320.00"))
                        .overallTotal(new BigDecimal("320.00"))
                        .build());

        mockMvc.perform(post("/api/expenses")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amount": 320.00,
                                  "category": "Groceries",
                                  "description": "Fresh produce",
                                  "transactionDate": "2026-12-04",
                                  "paymentMethod": "UPI"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.category").value("Groceries"));

        mockMvc.perform(get("/api/expenses")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount").value(1))
                .andExpect(jsonPath("$.filteredTotal").value(320.00));
    }

    @Test
    void createListAndDeleteIncomesWorkWithJwt() throws Exception {
        String token = issueTokenFor("alex@example.com");
        IncomeResponse created = IncomeResponse.builder()
                .id(5L)
                .amount(new BigDecimal("12500.00"))
                .category("Freelancing")
                .description("Design sprint")
                .incomeDate(LocalDate.of(2026, 12, 4))
                .sourceName("North Studio")
                .build();

        when(incomeService.create(eq("alex@example.com"), any())).thenReturn(created);
        when(incomeService.list(eq("alex@example.com"), any(), any(), any(), any(), any(), any()))
                .thenReturn(IncomeListResponse.builder()
                        .items(List.of(created))
                        .totalCount(1)
                        .filteredTotal(new BigDecimal("12500.00"))
                        .overallTotal(new BigDecimal("12500.00"))
                        .currentMonthTotal(new BigDecimal("12500.00"))
                        .build());

        mockMvc.perform(post("/api/incomes")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "amount": 12500.00,
                                  "category": "Freelancing",
                                  "description": "Design sprint",
                                  "incomeDate": "2026-12-04",
                                  "sourceName": "North Studio"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5));

        mockMvc.perform(get("/api/incomes")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentMonthTotal").value(12500.00));

        mockMvc.perform(delete("/api/incomes/5")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    @Test
    void accessingAnotherUsersExpenseReturns404() throws Exception {
        String token = issueTokenFor("other@example.com");
        when(expenseService.getById("other@example.com", 999L))
                .thenThrow(new ResourceNotFoundException("Expense record not found."));

        mockMvc.perform(get("/api/expenses/999")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Expense record not found."));
    }
}
