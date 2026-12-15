package com.expensetracker.service;

import com.expensetracker.dto.MessageResponse;
import com.expensetracker.dto.ResetPasswordRequest;
import com.expensetracker.dto.ResetTokenValidationResponse;
import com.expensetracker.entity.PasswordResetToken;
import com.expensetracker.entity.User;
import com.expensetracker.exception.EmailServiceNotConfiguredException;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.repository.PasswordResetTokenRepository;
import com.expensetracker.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Handles secure forgot-password requests, SHA-256 hashed single-use reset tokens,
 * expiry verification, and BCrypt password updates.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    static final long TOKEN_TTL_MINUTES = 15;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String GENERIC_FORGOT_MESSAGE =
            "If an account exists for that email address, a password reset link has been sent.";

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordResetRateLimiter rateLimiter;
    private final PasswordResetEmailService emailService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.reset.frontend-base-url:http://localhost:5173}")
    private String configuredFrontendBaseUrl;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String[] corsAllowedOrigins;

    @Transactional
    public MessageResponse requestPasswordReset(String rawEmail, String clientIp) {
        String normalizedEmail = normalizeEmail(rawEmail);
        rateLimiter.checkForgotPasswordAllowed(clientIp, normalizedEmail);

        if (!emailService.isConfigured()) {
            throw new EmailServiceNotConfiguredException(
                    "Password reset email delivery is not configured on this server. Configure BREVO_API_KEY and MAIL_FROM, or SMTP credentials (MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM) to enable reset emails.");
        }

        String frontendBaseUrl = resolveFrontendBaseUrl();
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            Instant now = Instant.now();
            tokenRepository.invalidateActiveTokensForUser(user.getId(), now);

            String rawToken = generateRawToken();
            PasswordResetToken entity = PasswordResetToken.builder()
                    .user(user)
                    .tokenHash(hashToken(rawToken))
                    .expiresAt(now.plus(TOKEN_TTL_MINUTES, ChronoUnit.MINUTES))
                    .build();
            tokenRepository.save(entity);

            String resetLink = frontendBaseUrl
                    + "/reset-password?token="
                    + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);

            emailService.sendPasswordResetEmail(
                    user.getEmail(),
                    user.getFullName(),
                    resetLink,
                    TOKEN_TTL_MINUTES);
            log.info("Issued single-use password reset token for user ID {}", user.getId());
        }

        return MessageResponse.builder()
                .message(GENERIC_FORGOT_MESSAGE)
                .build();
    }

    @Transactional(readOnly = true)
    public ResetTokenValidationResponse validateToken(String rawToken, String clientIp) {
        rateLimiter.checkResetAttemptAllowed(clientIp);
        findValidTokenOrThrow(rawToken, Instant.now());
        return ResetTokenValidationResponse.builder()
                .valid(true)
                .message("Password reset link verified.")
                .build();
    }

    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request, String clientIp) {
        rateLimiter.checkResetAttemptAllowed(clientIp);

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new InvalidInputException(
                    "Password confirmation does not match.",
                    Map.of("confirmPassword", "Passwords do not match."));
        }

        Instant now = Instant.now();
        PasswordResetToken resetToken = findValidTokenOrThrow(request.getToken(), now);
        User user = resetToken.getUser();

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsedAt(now);
        tokenRepository.save(resetToken);
        tokenRepository.invalidateActiveTokensForUser(user.getId(), now);

        log.info("Completed single-use password reset for user ID {}", user.getId());
        return MessageResponse.builder()
                .message("Your password has been reset successfully. You can now sign in with your new password.")
                .build();
    }

    private PasswordResetToken findValidTokenOrThrow(String rawToken, Instant now) {
        if (rawToken == null || rawToken.trim().isEmpty()) {
            throw new InvalidInputException("Password reset link is missing or invalid.");
        }
        String hash = hashToken(rawToken.trim());
        PasswordResetToken token = tokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new InvalidInputException("This password reset link is invalid."));

        if (token.getUsedAt() != null) {
            throw new InvalidInputException(
                    "This password reset link has already been used. Please request a new one.");
        }
        if (token.getExpiresAt().isBefore(now)) {
            throw new InvalidInputException(
                    "This password reset link has expired. Please request a new one.");
        }
        return token;
    }

    private String resolveFrontendBaseUrl() {
        if (configuredFrontendBaseUrl != null && !configuredFrontendBaseUrl.trim().isEmpty()) {
            return configuredFrontendBaseUrl.trim().replaceAll("/+$", "");
        }
        if (corsAllowedOrigins != null) {
            Optional<String> firstOrigin = Arrays.stream(corsAllowedOrigins)
                    .map(String::trim)
                    .filter(s -> !s.isEmpty() && !s.contains("*"))
                    .findFirst();
            if (firstOrigin.isPresent()) {
                return firstOrigin.get().replaceAll("/+$", "");
            }
        }
        return "http://localhost:5173";
    }

    private String generateRawToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
