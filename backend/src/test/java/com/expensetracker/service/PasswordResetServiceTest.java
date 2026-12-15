package com.expensetracker.service;

import com.expensetracker.dto.MessageResponse;
import com.expensetracker.dto.ResetPasswordRequest;
import com.expensetracker.dto.ResetTokenValidationResponse;
import com.expensetracker.entity.PasswordResetToken;
import com.expensetracker.entity.User;
import com.expensetracker.exception.EmailServiceNotConfiguredException;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.TooManyRequestsException;
import com.expensetracker.repository.PasswordResetTokenRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private PasswordResetEmailService emailService;

    private PasswordResetRateLimiter rateLimiter;
    private PasswordEncoder passwordEncoder;
    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        rateLimiter = new PasswordResetRateLimiter();
        passwordEncoder = new BCryptPasswordEncoder();
        service = new PasswordResetService(
                userRepository, tokenRepository, rateLimiter, emailService, passwordEncoder);
        ReflectionTestUtils.setField(service, "configuredFrontendBaseUrl", "https://app.example.com");
    }

    @Test
    void requestResetFailsExplicitlyWhenEmailNotConfigured() {
        when(emailService.isConfigured()).thenReturn(false);

        assertThatThrownBy(() -> service.requestPasswordReset("user@example.com", "10.0.0.1"))
                .isInstanceOf(EmailServiceNotConfiguredException.class)
                .hasMessageContaining("not configured");

        verify(userRepository, never()).findByEmailIgnoreCase(any());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    void requestResetReturnsGenericMessageWhenUserDoesNotExist() {
        when(emailService.isConfigured()).thenReturn(true);
        when(userRepository.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());

        MessageResponse response = service.requestPasswordReset("Unknown@Example.com ", "10.0.0.2");

        assertThat(response.getMessage()).contains("If an account exists");
        verify(tokenRepository, never()).save(any());
        verify(emailService, never()).sendPasswordResetEmail(any(), any(), any(), anyLong());
    }

    @Test
    void requestResetStoresOnlyHashedTokenAndSendsLink() {
        User user = User.builder()
                .id(42L)
                .fullName("Shravyaa")
                .email("user@example.com")
                .password("$2a$10$oldhash")
                .build();

        when(emailService.isConfigured()).thenReturn(true);
        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(user));

        MessageResponse response = service.requestPasswordReset("user@example.com", "10.0.0.3");
        assertThat(response.getMessage()).contains("If an account exists");

        ArgumentCaptor<PasswordResetToken> tokenCaptor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokenRepository).invalidateActiveTokensForUser(eq(42L), any(Instant.class));
        verify(tokenRepository).save(tokenCaptor.capture());

        ArgumentCaptor<String> linkCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetEmail(
                eq("user@example.com"),
                eq("Shravyaa"),
                linkCaptor.capture(),
                eq(15L));

        String link = linkCaptor.getValue();
        assertThat(link).startsWith("https://app.example.com/reset-password?token=");
        String rawToken = link.substring(link.indexOf("token=") + "token=".length());

        PasswordResetToken saved = tokenCaptor.getValue();
        assertThat(saved.getTokenHash()).isNotEqualTo(rawToken);
        assertThat(saved.getTokenHash()).hasSize(64);
        assertThat(saved.getTokenHash()).isEqualTo(service.hashToken(rawToken));
        assertThat(saved.getUsedAt()).isNull();
    }

    @Test
    void resetPasswordRejectsExpiredOrUsedTokens() {
        User user = User.builder().id(1L).email("u@example.com").password("old").build();
        String rawToken = "sample-raw-token";
        String hash = service.hashToken(rawToken);

        PasswordResetToken expired = PasswordResetToken.builder()
                .id(10L)
                .user(user)
                .tokenHash(hash)
                .expiresAt(Instant.now().minus(1, ChronoUnit.MINUTES))
                .build();

        when(tokenRepository.findByTokenHash(hash)).thenReturn(Optional.of(expired));

        ResetPasswordRequest req = new ResetPasswordRequest();
        req.setToken(rawToken);
        req.setNewPassword("NewStrongPass1!");
        req.setConfirmPassword("NewStrongPass1!");

        assertThatThrownBy(() -> service.resetPassword(req, "10.0.0.4"))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("expired");

        PasswordResetToken used = PasswordResetToken.builder()
                .id(11L)
                .user(user)
                .tokenHash(hash)
                .expiresAt(Instant.now().plus(10, ChronoUnit.MINUTES))
                .usedAt(Instant.now().minus(1, ChronoUnit.MINUTES))
                .build();
        when(tokenRepository.findByTokenHash(hash)).thenReturn(Optional.of(used));

        assertThatThrownBy(() -> service.resetPassword(req, "10.0.0.4"))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("already been used");
    }

    @Test
    void resetPasswordHashesNewPasswordWithBcryptAndInvalidatesToken() {
        User user = User.builder().id(7L).email("u@example.com").password("oldHash").build();
        String rawToken = "valid-single-use-token";
        String hash = service.hashToken(rawToken);

        PasswordResetToken token = PasswordResetToken.builder()
                .id(20L)
                .user(user)
                .tokenHash(hash)
                .expiresAt(Instant.now().plus(10, ChronoUnit.MINUTES))
                .build();

        when(tokenRepository.findByTokenHash(hash)).thenReturn(Optional.of(token));

        ResetTokenValidationResponse valRes = service.validateToken(rawToken, "10.0.0.5");
        assertThat(valRes.isValid()).isTrue();

        ResetPasswordRequest req = new ResetPasswordRequest();
        req.setToken(rawToken);
        req.setNewPassword("BrandNewPass99!");
        req.setConfirmPassword("BrandNewPass99!");

        MessageResponse res = service.resetPassword(req, "10.0.0.5");
        assertThat(res.getMessage()).contains("reset successfully");

        assertThat(user.getPassword()).startsWith("$2");
        assertThat(passwordEncoder.matches("BrandNewPass99!", user.getPassword())).isTrue();
        assertThat(token.getUsedAt()).isNotNull();
        verify(userRepository).save(user);
        verify(tokenRepository).invalidateActiveTokensForUser(eq(7L), any(Instant.class));
    }

    @Test
    void rateLimiterBlocksExcessiveForgotPasswordRequests() {
        when(emailService.isConfigured()).thenReturn(true);
        when(userRepository.findByEmailIgnoreCase(any())).thenReturn(Optional.empty());

        for (int i = 0; i < 3; i++) {
            service.requestPasswordReset("victim@example.com", "10.0.0." + (10 + i));
        }

        assertThatThrownBy(() -> service.requestPasswordReset("victim@example.com", "10.0.0.99"))
                .isInstanceOf(TooManyRequestsException.class);
    }
}
