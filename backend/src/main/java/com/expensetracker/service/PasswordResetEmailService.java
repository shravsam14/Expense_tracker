package com.expensetracker.service;

import com.expensetracker.exception.EmailServiceNotConfiguredException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

/**
 * Sends transactional password reset emails via configured SMTP credentials.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetEmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.mail.from:}")
    private String mailFrom;

    public boolean isConfigured() {
        return mailSenderProvider.getIfAvailable() != null
                && isNonBlank(mailHost)
                && isNonBlank(mailUsername)
                && isNonBlank(mailPassword);
    }

    public void sendPasswordResetEmail(String recipientEmail, String recipientName, String resetLink, long expiryMinutes) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (!isConfigured() || mailSender == null) {
            throw new EmailServiceNotConfiguredException(
                    "Password reset email delivery is not configured yet. Please configure MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM.");
        }

        String fromAddress = isNonBlank(mailFrom) ? mailFrom.trim() : mailUsername.trim();
        String displayName = isNonBlank(recipientName) ? recipientName.trim() : "there";

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress);
            helper.setTo(recipientEmail);
            helper.setSubject("ExpenseTracker — Reset Your Password");

            String plainText = "Hello " + displayName + ",\n\n"
                    + "We received a request to reset your ExpenseTracker password.\n"
                    + "Open the link below within " + expiryMinutes + " minutes to set a new password:\n\n"
                    + resetLink + "\n\n"
                    + "If you did not request this reset, you can safely ignore this email — your password remains unchanged.\n";

            String htmlBody = """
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

            helper.setText(plainText, htmlBody);
            mailSender.send(message);
        } catch (MessagingException | MailException ex) {
            log.error("Failed to dispatch password reset email via configured SMTP host.");
            throw new IllegalStateException("Unable to send password reset email right now. Please try again later.", ex);
        }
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
