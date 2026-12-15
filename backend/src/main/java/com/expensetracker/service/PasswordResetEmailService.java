package com.expensetracker.service;

import com.expensetracker.exception.EmailDeliveryException;
import com.expensetracker.exception.EmailServiceNotConfiguredException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Sends transactional password reset emails via Brevo HTTPS API when {@code BREVO_API_KEY}
 * is configured, or falls back to SMTP ({@link JavaMailSender}) for local development when absent.
 */
@Slf4j
@Service
public class PasswordResetEmailService {

    enum TransportMode {
        BREVO_HTTPS,
        SMTP
    }

    private static final String DEFAULT_BREVO_URL = "https://api.brevo.com/v3/smtp/email";
    private static final String DEFAULT_SENDER_NAME = "ExpenseTracker";
    private static final Duration BREVO_REQUEST_TIMEOUT = Duration.ofSeconds(10);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${app.mail.brevo.api-key:}")
    private String brevoApiKey;

    @Value("${app.mail.brevo.url:" + DEFAULT_BREVO_URL + "}")
    private String brevoApiUrl = DEFAULT_BREVO_URL;

    @Value("${app.mail.sender-name:" + DEFAULT_SENDER_NAME + "}")
    private String senderName = DEFAULT_SENDER_NAME;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.mail.from:}")
    private String mailFrom;

    @Autowired
    public PasswordResetEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            ObjectMapper objectMapper) {
        this(
                mailSenderProvider,
                objectMapper,
                HttpClient.newBuilder()
                        .connectTimeout(Duration.ofSeconds(5))
                        .build());
    }

    PasswordResetEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            ObjectMapper objectMapper,
            HttpClient httpClient) {
        this.mailSenderProvider = mailSenderProvider;
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
    }

    TransportMode resolveTransportMode() {
        return isNonBlank(brevoApiKey) ? TransportMode.BREVO_HTTPS : TransportMode.SMTP;
    }

    public boolean isConfigured() {
        if (resolveTransportMode() == TransportMode.BREVO_HTTPS) {
            return isNonBlank(brevoApiKey)
                    && isNonBlank(mailFrom)
                    && isNonBlank(brevoApiUrl);
        }
        return mailSenderProvider.getIfAvailable() != null
                && isNonBlank(mailHost)
                && isNonBlank(mailUsername)
                && isNonBlank(mailPassword);
    }

    public void sendPasswordResetEmail(
            String recipientEmail, String recipientName, String resetLink, long expiryMinutes) {
        TransportMode transportMode = resolveTransportMode();
        if (!isConfigured()) {
            if (transportMode == TransportMode.BREVO_HTTPS) {
                throw new EmailServiceNotConfiguredException(
                        "Password reset email delivery is not configured yet. Please configure BREVO_API_KEY and MAIL_FROM.");
            }
            throw new EmailServiceNotConfiguredException(
                    "Password reset email delivery is not configured yet. Please configure MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM.");
        }

        String displayName = isNonBlank(recipientName) ? recipientName.trim() : "there";
        String subject = "ExpenseTracker — Reset Your Password";
        String plainText = buildPlainTextBody(displayName, resetLink, expiryMinutes);
        String htmlBody = buildHtmlBody(displayName, resetLink, expiryMinutes);

        if (transportMode == TransportMode.BREVO_HTTPS) {
            sendViaBrevo(recipientEmail, displayName, subject, plainText, htmlBody);
            return;
        }
        sendViaSmtp(recipientEmail, subject, plainText, htmlBody);
    }

    private void sendViaBrevo(
            String recipientEmail,
            String recipientDisplayName,
            String subject,
            String plainText,
            String htmlBody) {
        String effectiveSenderName = isNonBlank(senderName) ? senderName.trim() : DEFAULT_SENDER_NAME;

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sender", Map.of(
                "name", effectiveSenderName,
                "email", mailFrom.trim()));
        payload.put("to", List.of(Map.of(
                "email", recipientEmail,
                "name", recipientDisplayName)));
        payload.put("subject", subject);
        payload.put("textContent", plainText);
        payload.put("htmlContent", htmlBody);

        try {
            String requestBody = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(brevoApiUrl.trim()))
                    .timeout(BREVO_REQUEST_TIMEOUT)
                    .header("api-key", brevoApiKey.trim())
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

            int statusCode = response.statusCode();
            if (statusCode < 200 || statusCode >= 300) {
                log.error("Failed to dispatch password reset email via Brevo HTTPS API (HTTP status {}).", statusCode);
                throw new EmailDeliveryException(
                        "Brevo HTTPS API returned HTTP status " + statusCode + ".");
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("Interrupted while dispatching password reset email via Brevo HTTPS API.");
            throw new EmailDeliveryException("Password reset email dispatch interrupted.", ex);
        } catch (IOException | IllegalArgumentException ex) {
            log.error("Failed to dispatch password reset email via Brevo HTTPS API: {}",
                    ex.getClass().getSimpleName());
            throw new EmailDeliveryException("Failed to dispatch password reset email via Brevo HTTPS API.", ex);
        }
    }

    private void sendViaSmtp(
            String recipientEmail, String subject, String plainText, String htmlBody) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new EmailServiceNotConfiguredException(
                    "Password reset email delivery is not configured yet. Please configure MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM.");
        }

        String fromAddress = isNonBlank(mailFrom) ? mailFrom.trim() : mailUsername.trim();
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress);
            helper.setTo(recipientEmail);
            helper.setSubject(subject);
            helper.setText(plainText, htmlBody);
            mailSender.send(message);
        } catch (MessagingException | MailException ex) {
            log.error("Failed to dispatch password reset email via configured SMTP host.");
            throw new EmailDeliveryException("Failed to dispatch password reset email via SMTP.", ex);
        }
    }

    private String buildPlainTextBody(String displayName, String resetLink, long expiryMinutes) {
        return "Hello " + displayName + ",\n\n"
                + "We received a request to reset your ExpenseTracker password.\n"
                + "Open the link below within " + expiryMinutes + " minutes to set a new password:\n\n"
                + resetLink + "\n\n"
                + "If you did not request this reset, you can safely ignore this email — your password remains unchanged.\n";
    }

    private String buildHtmlBody(String displayName, String resetLink, long expiryMinutes) {
        return """
                <div style="background-color:#260710;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#F8EBDD;">
                  <div style="max-width:520px;margin:0 auto;background-color:#380D1B;border:1px solid #5E2133;border-radius:16px;padding:28px;">
                    <p style="margin:0 0 8px 0;font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#D8B58A;font-weight:bold;">ExpenseTracker</p>
                    <h1 style="margin:0 0 14px 0;font-size:22px;color:#F8EBDD;">Reset Your Password</h1>
                    <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#D4BCB1;">
                      Hello %s, we received a request to reset your ExpenseTracker password.
                    </p>
                    <p style="margin:0 0 22px 0;">
                      <a href="%s" style="display:inline-block;background-color:#D8B58A;color:#260710;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:999px;">
                        Reset Password
                      </a>
                    </p>
                    <p style="margin:0 0 12px 0;font-size:12px;line-height:1.5;color:#D4BCB1;">
                      This single-use link expires in <strong>%d minutes</strong>. If you did not request a password reset, you can safely ignore this email.
                    </p>
                  </div>
                </div>
                """.formatted(escapeHtml(displayName), resetLink, expiryMinutes);
    }

    private boolean isNonBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private String escapeHtml(String raw) {
        return raw
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
