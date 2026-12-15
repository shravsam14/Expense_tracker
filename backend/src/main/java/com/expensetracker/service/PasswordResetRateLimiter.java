package com.expensetracker.service;

import com.expensetracker.exception.TooManyRequestsException;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding-window rate limiter protecting forgot/reset password endpoints from abuse.
 */
@Component
public class PasswordResetRateLimiter {

    private static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int MAX_FORGOT_PER_IP = 5;
    private static final int MAX_FORGOT_PER_EMAIL = 3;
    private static final int MAX_RESET_PER_IP = 10;

    private final ConcurrentHashMap<String, Deque<Instant>> buckets = new ConcurrentHashMap<>();

    public void checkForgotPasswordAllowed(String clientIp, String normalizedEmail) {
        enforce("forgot-ip:" + normalizeKey(clientIp), MAX_FORGOT_PER_IP,
                "Too many password reset requests from your network. Please wait 15 minutes and try again.");
        enforce("forgot-email:" + normalizeKey(normalizedEmail), MAX_FORGOT_PER_EMAIL,
                "Too many password reset requests for this email. Please wait 15 minutes before requesting again.");
    }

    public void checkResetAttemptAllowed(String clientIp) {
        enforce("reset-ip:" + normalizeKey(clientIp), MAX_RESET_PER_IP,
                "Too many reset verification attempts. Please wait 15 minutes and try again.");
    }

    private void enforce(String key, int maxRequests, String message) {
        Instant now = Instant.now();
        Instant cutoff = now.minus(WINDOW);

        Deque<Instant> timestamps = buckets.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                throw new TooManyRequestsException(message);
            }
            timestamps.addLast(now);
        }

        if (buckets.size() > 10_000) {
            pruneStaleBuckets(cutoff);
        }
    }

    private void pruneStaleBuckets(Instant cutoff) {
        buckets.entrySet().removeIf(entry -> {
            Deque<Instant> q = entry.getValue();
            synchronized (q) {
                while (!q.isEmpty() && q.peekFirst().isBefore(cutoff)) {
                    q.pollFirst();
                }
                return q.isEmpty();
            }
        });
    }

    private String normalizeKey(String raw) {
        if (raw == null || raw.isBlank()) {
            return "unknown";
        }
        return raw.trim();
    }
}
