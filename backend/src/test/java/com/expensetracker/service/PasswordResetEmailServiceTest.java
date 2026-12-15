package com.expensetracker.service;

import com.expensetracker.exception.EmailDeliveryException;
import com.expensetracker.exception.EmailServiceNotConfiguredException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.SocketTimeoutException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetEmailServiceTest {

    @Mock
    private ObjectProvider<JavaMailSender> mailSenderProvider;

    @Mock
    private JavaMailSender javaMailSender;

    @Mock
    private HttpClient httpClient;

    @Mock
    private HttpResponse<String> httpResponse;

    private ObjectMapper objectMapper;
    private PasswordResetEmailService emailService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        emailService = new PasswordResetEmailService(mailSenderProvider, objectMapper, httpClient);
    }

    @Test
    void selectsBrevoWhenApiKeyConfiguredAndSendsExpectedJsonRequest() throws Exception {
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-brevo-key");
        ReflectionTestUtils.setField(emailService, "mailFrom", "sender@example.com");
        ReflectionTestUtils.setField(emailService, "mailHost", "smtp.gmail.com");
        ReflectionTestUtils.setField(emailService, "mailUsername", "sender@example.com");
        ReflectionTestUtils.setField(emailService, "mailPassword", "local-app-pass");

        when(httpResponse.statusCode()).thenReturn(201);
        when(httpClient.<String>send(any(HttpRequest.class), any())).thenReturn(httpResponse);

        assertThat(emailService.resolveTransportMode())
                .isEqualTo(PasswordResetEmailService.TransportMode.BREVO_HTTPS);
        assertThat(emailService.isConfigured()).isTrue();

        emailService.sendPasswordResetEmail(
                "user@example.com",
                "Alex Morgan",
                "https://expensetracker-web-psi.vercel.app/reset-password?token=abc",
                15L);

        ArgumentCaptor<HttpRequest> requestCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(httpClient).send(requestCaptor.capture(), any());
        verify(mailSenderProvider, never()).getIfAvailable();

        HttpRequest req = requestCaptor.getValue();
        assertThat(req.uri().toString()).isEqualTo("https://api.brevo.com/v3/smtp/email");
        assertThat(req.method()).isEqualTo("POST");
        assertThat(req.headers().firstValue("api-key")).contains("test-brevo-key");
        assertThat(req.headers().firstValue("Content-Type")).contains("application/json");
    }

    @Test
    void selectsSmtpWhenBrevoApiKeyIsAbsent() {
        ReflectionTestUtils.setField(emailService, "brevoApiKey", " ");
        ReflectionTestUtils.setField(emailService, "mailHost", "smtp.gmail.com");
        ReflectionTestUtils.setField(emailService, "mailUsername", "user@gmail.com");
        ReflectionTestUtils.setField(emailService, "mailPassword", "abcdefghijklmnop");
        ReflectionTestUtils.setField(emailService, "mailFrom", "user@gmail.com");

        when(mailSenderProvider.getIfAvailable()).thenReturn(javaMailSender);
        when(javaMailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));

        assertThat(emailService.resolveTransportMode())
                .isEqualTo(PasswordResetEmailService.TransportMode.SMTP);
        assertThat(emailService.isConfigured()).isTrue();

        emailService.sendPasswordResetEmail(
                "recipient@example.com",
                "Shravyaa",
                "http://localhost:5173/reset-password?token=xyz",
                15L);

        verify(javaMailSender).send(any(MimeMessage.class));
    }

    @Test
    void throwsEmailDeliveryExceptionOnBrevoHttpErrorWithoutFallbackToSmtp() throws Exception {
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-brevo-key");
        ReflectionTestUtils.setField(emailService, "mailFrom", "sender@example.com");

        when(httpResponse.statusCode()).thenReturn(401);
        when(httpClient.<String>send(any(HttpRequest.class), any())).thenReturn(httpResponse);

        assertThatThrownBy(() -> emailService.sendPasswordResetEmail(
                "user@example.com",
                "Alex",
                "https://expensetracker-web-psi.vercel.app/reset-password?token=abc",
                15L))
                .isInstanceOf(EmailDeliveryException.class)
                .hasMessageContaining("401");

        verify(javaMailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void throwsEmailDeliveryExceptionOnBrevoConnectionFailureWithoutFallbackToSmtp() throws Exception {
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-brevo-key");
        ReflectionTestUtils.setField(emailService, "mailFrom", "sender@example.com");

        when(httpClient.<String>send(any(HttpRequest.class), any()))
                .thenThrow(new SocketTimeoutException("Connect timed out"));

        assertThatThrownBy(() -> emailService.sendPasswordResetEmail(
                "user@example.com",
                "Alex",
                "https://expensetracker-web-psi.vercel.app/reset-password?token=abc",
                15L))
                .isInstanceOf(EmailDeliveryException.class)
                .hasCauseInstanceOf(IOException.class);

        verify(javaMailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void throwsEmailDeliveryExceptionOnSmtpFailure() {
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "");
        ReflectionTestUtils.setField(emailService, "mailHost", "smtp.gmail.com");
        ReflectionTestUtils.setField(emailService, "mailUsername", "user@gmail.com");
        ReflectionTestUtils.setField(emailService, "mailPassword", "abcdefghijklmnop");

        when(mailSenderProvider.getIfAvailable()).thenReturn(javaMailSender);
        when(javaMailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailSendException("SMTP connect timed out")).when(javaMailSender).send(any(MimeMessage.class));

        assertThatThrownBy(() -> emailService.sendPasswordResetEmail(
                "user@example.com",
                "Alex",
                "http://localhost:5173/reset-password?token=abc",
                15L))
                .isInstanceOf(EmailDeliveryException.class)
                .hasMessageContaining("SMTP");
    }

    @Test
    void reportsMissingConfigurationForBrevoAndSmtpAccurately() {
        // Brevo API key present, but MAIL_FROM missing -> must NOT fall back to SMTP
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-brevo-key");
        ReflectionTestUtils.setField(emailService, "mailFrom", "");
        ReflectionTestUtils.setField(emailService, "mailHost", "smtp.gmail.com");
        ReflectionTestUtils.setField(emailService, "mailUsername", "user@gmail.com");
        ReflectionTestUtils.setField(emailService, "mailPassword", "abcdefghijklmnop");

        assertThat(emailService.isConfigured()).isFalse();
        assertThatThrownBy(() -> emailService.sendPasswordResetEmail(
                "user@example.com",
                "Alex",
                "https://expensetracker-web-psi.vercel.app/reset-password?token=abc",
                15L))
                .isInstanceOf(EmailServiceNotConfiguredException.class)
                .hasMessageContaining("MAIL_FROM");

        // Neither Brevo nor complete SMTP configured
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "");
        ReflectionTestUtils.setField(emailService, "mailPassword", "");
        when(mailSenderProvider.getIfAvailable()).thenReturn(javaMailSender);

        assertThat(emailService.isConfigured()).isFalse();
        assertThatThrownBy(() -> emailService.sendPasswordResetEmail(
                "user@example.com",
                "Alex",
                "http://localhost:5173/reset-password?token=abc",
                15L))
                .isInstanceOf(EmailServiceNotConfiguredException.class)
                .hasMessageContaining("not configured");
    }

    @Test
    void brevoPayloadIncludesSenderNameExpenseTrackerAndResetLink() throws Exception {
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-brevo-key");
        ReflectionTestUtils.setField(emailService, "mailFrom", "verified@example.com");

        StringBuilder capturedBody = new StringBuilder();
        when(httpResponse.statusCode()).thenReturn(201);
        when(httpClient.<String>send(any(HttpRequest.class), any())).thenAnswer(invocation -> {
            HttpRequest req = invocation.getArgument(0);
            req.bodyPublisher().ifPresent(pub -> {
                var subscriber = new java.util.concurrent.Flow.Subscriber<java.nio.ByteBuffer>() {
                    @Override
                    public void onSubscribe(java.util.concurrent.Flow.Subscription s) {
                        s.request(Long.MAX_VALUE);
                    }

                    @Override
                    public void onNext(java.nio.ByteBuffer item) {
                        byte[] bytes = new byte[item.remaining()];
                        item.get(bytes);
                        capturedBody.append(new String(bytes, java.nio.charset.StandardCharsets.UTF_8));
                    }

                    @Override
                    public void onError(Throwable throwable) {}

                    @Override
                    public void onComplete() {}
                };
                pub.subscribe(subscriber);
            });
            return httpResponse;
        });

        String resetUrl = "https://expensetracker-web-psi.vercel.app/reset-password?token=tok123";
        emailService.sendPasswordResetEmail("to@example.com", "Shravyaa", resetUrl, 15L);

        JsonNode root = objectMapper.readTree(capturedBody.toString());
        assertThat(root.path("sender").path("name").asText()).isEqualTo("ExpenseTracker");
        assertThat(root.path("sender").path("email").asText()).isEqualTo("verified@example.com");
        assertThat(root.path("to").get(0).path("email").asText()).isEqualTo("to@example.com");
        assertThat(root.path("to").get(0).path("name").asText()).isEqualTo("Shravyaa");
        assertThat(root.path("subject").asText()).isEqualTo("ExpenseTracker — Reset Your Password");
        assertThat(root.path("textContent").asText()).contains(resetUrl);
        assertThat(root.path("htmlContent").asText()).contains(resetUrl);
    }
}
