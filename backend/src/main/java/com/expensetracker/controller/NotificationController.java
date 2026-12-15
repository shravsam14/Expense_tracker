package com.expensetracker.controller;

import com.expensetracker.dto.NotificationListResponse;
import com.expensetracker.dto.NotificationResponse;
import com.expensetracker.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * REST API endpoints for persisted user notifications and unread status management.
 */
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<NotificationListResponse> listAll(Authentication authentication) {
        return ResponseEntity.ok(notificationService.listAll(authentication.getName()));
    }

    @GetMapping("/unread")
    public ResponseEntity<NotificationListResponse> listUnread(Authentication authentication) {
        return ResponseEntity.ok(notificationService.listUnread(authentication.getName()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markRead(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markRead(authentication.getName(), id));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllRead(Authentication authentication) {
        int updated = notificationService.markAllRead(authentication.getName());
        return ResponseEntity.ok(Map.of("updatedCount", updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            Authentication authentication,
            @PathVariable Long id) {
        notificationService.delete(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
