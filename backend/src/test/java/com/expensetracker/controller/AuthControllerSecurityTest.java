package com.expensetracker.controller;

import com.expensetracker.config.CorsConfig;
import com.expensetracker.config.SecurityConfig;
import com.expensetracker.dto.AuthResponse;
import com.expensetracker.dto.MessageResponse;
import com.expensetracker.dto.ResetTokenValidationResponse;
import com.expensetracker.dto.UserResponse;
import com.expensetracker.exception.DuplicateResourceException;
import com.expensetracker.exception.EmailDeliveryException;
import com.expensetracker.exception.EmailServiceNotConfiguredException;
import com.expensetracker.exception.InvalidCredentialsException;
import com.expensetracker.exception.TooManyRequestsException;
import com.expensetracker.security.CustomUserDetailsService;
import com.expensetracker.security.JwtAuthenticationFilter;
import com.expensetracker.security.JwtService;
import com.expensetracker.service.AuthService;
import com.expensetracker.service.PasswordResetService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = {
        "app.jwt.secret=TestJwtSecretKeyForExpenseTrackerAtLeast32BytesLong!!",
        "app.cors.allowed-origins=http://localhost:5173"
})
class AuthControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private PasswordResetService passwordResetService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void registerReturnsCreatedWithoutAuthentication() throws Exception {
        AuthResponse response = AuthResponse.builder()
                .token("jwt-token")
                .tokenType("Bearer")
                .expiresIn(86400)
                .user(UserResponse.builder()
                        .id(1L)
                        .fullName("Alex Morgan")
                        .email("alex@example.com")
                        .createdAt(Instant.now())
                        .build())
                .build();

        when(authService.register(any())).thenReturn(response);

        mockMvc.perform(post("/api/auth/register")
                        .header("Origin", "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Alex Morgan",
                                  "email": "alex@example.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.user.email").value("alex@example.com"));
    }

    @Test
    void registerRejectsInvalidInputWithValidationErrors() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "",
                                  "email": "not-an-email",
                                  "password": "short"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.fullName").exists())
                .andExpect(jsonPath("$.validationErrors.email").exists())
                .andExpect(jsonPath("$.validationErrors.password").exists());
    }

    @Test
    void registerReturnsConflictForDuplicateEmail() throws Exception {
        when(authService.register(any()))
                .thenThrow(new DuplicateResourceException("An account with this email already exists."));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Alex Morgan",
                                  "email": "alex@example.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("An account with this email already exists."));
    }

    @Test
    void loginReturnsUnauthorizedForInvalidCredentials() throws Exception {
        when(authService.login(any()))
                .thenThrow(new InvalidCredentialsException("Invalid email or password."));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "alex@example.com",
                                  "password": "WrongPassword"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password."));
    }

    @Test
    void protectedEndpointRequiresValidJwt() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void protectedEndpointAllowsValidJwt() throws Exception {
        com.expensetracker.entity.User entity = com.expensetracker.entity.User.builder()
                .id(1L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .build();
        String token = jwtService.generateToken(entity, false);

        when(customUserDetailsService.loadUserByUsername("alex@example.com"))
                .thenReturn(new User("alex@example.com", "hashed", Collections.emptyList()));
        when(authService.getCurrentUser("alex@example.com"))
                .thenReturn(UserResponse.builder()
                        .id(1L)
                        .fullName("Alex Morgan")
                        .email("alex@example.com")
                        .createdAt(Instant.now())
                        .build());

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alex@example.com"))
                .andExpect(jsonPath("$.fullName").value("Alex Morgan"));
    }

    @Test
    void forgotPasswordIsPublicAndHandlesConfiguredAndUnconfiguredStates() throws Exception {
        when(passwordResetService.requestPasswordReset(any(), any()))
                .thenReturn(MessageResponse.builder()
                        .message("If an account exists for that email address, a password reset link has been sent.")
                        .build());

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").exists());

        doThrow(new EmailServiceNotConfiguredException("Email service is not configured."))
                .when(passwordResetService)
                .requestPasswordReset(any(), any());

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@example.com\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503));

        doThrow(new TooManyRequestsException("Too many requests."))
                .when(passwordResetService)
                .requestPasswordReset(any(), any());

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@example.com\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void forgotPasswordMapsEmailDeliveryFailureToServiceUnavailableWithSafeMessage() throws Exception {
        doThrow(new EmailDeliveryException("Brevo HTTPS API returned HTTP status 401."))
                .when(passwordResetService)
                .requestPasswordReset(any(), any());

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alex@example.com\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(jsonPath("$.message").value(
                        "Unable to send password reset email right now. Please try again later."));
    }

    @Test
    void validateResetTokenIsPublicWithoutAuthentication() throws Exception {
        when(passwordResetService.validateToken(any(), any()))
                .thenReturn(ResetTokenValidationResponse.builder()
                        .valid(true)
                        .message("Password reset link verified.")
                        .build());

        mockMvc.perform(get("/api/auth/reset-password/validate")
                        .param("token", "sample-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.message").value("Password reset link verified."));
    }

    @Test
    void resetPasswordIsPublicAndSucceedsWithoutAuthentication() throws Exception {
        when(passwordResetService.resetPassword(any(), any()))
                .thenReturn(MessageResponse.builder()
                        .message("Your password has been reset successfully. You can now sign in with your new password.")
                        .build());

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "token": "sample-valid-token",
                                  "newPassword": "NewPassword123!",
                                  "confirmPassword": "NewPassword123!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Your password has been reset successfully. You can now sign in with your new password."));
    }

    @Test
    void resetPasswordRejectsMissingTokenWithBadRequest() throws Exception {
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "token": "",
                                  "newPassword": "NewPassword123!",
                                  "confirmPassword": "NewPassword123!"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.token").exists());
    }
}
