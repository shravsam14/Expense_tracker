package com.expensetracker.controller;

import com.expensetracker.dto.PasswordChangeRequest;
import com.expensetracker.dto.UserProfileRequest;
import com.expensetracker.dto.UserProfileResponse;
import com.expensetracker.dto.UserSettingsRequest;
import com.expensetracker.dto.UserSettingsResponse;
import com.expensetracker.service.SettingsService;
import com.expensetracker.service.SettingsService.ProfilePhotoPayload;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * REST API endpoints for user settings, extended profile, authenticated profile photo upload, and password updates.
 */
@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SettingsController {

    private final SettingsService settingsService;

    @GetMapping
    public ResponseEntity<UserSettingsResponse> getSettings(Authentication authentication) {
        return ResponseEntity.ok(settingsService.getSettings(authentication.getName()));
    }

    @PutMapping
    public ResponseEntity<UserSettingsResponse> updateSettings(
            Authentication authentication,
            @Valid @RequestBody UserSettingsRequest request) {
        return ResponseEntity.ok(settingsService.updateSettings(authentication.getName(), request));
    }

    @GetMapping("/profile")
    public ResponseEntity<UserProfileResponse> getProfile(Authentication authentication) {
        return ResponseEntity.ok(settingsService.getProfile(authentication.getName()));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UserProfileRequest request) {
        return ResponseEntity.ok(settingsService.updateProfile(authentication.getName(), request));
    }

    @PostMapping(value = "/profile/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserProfileResponse> uploadProfilePhoto(
            Authentication authentication,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(settingsService.uploadProfilePhoto(authentication.getName(), file));
    }

    @GetMapping("/profile/photo")
    public ResponseEntity<Resource> getProfilePhoto(Authentication authentication) {
        ProfilePhotoPayload payload = settingsService.getProfilePhoto(authentication.getName());
        return ResponseEntity.ok()
                .contentType(payload.mediaType())
                .cacheControl(CacheControl.noStore())
                .body(payload.resource());
    }

    @DeleteMapping("/profile/photo")
    public ResponseEntity<UserProfileResponse> deleteProfilePhoto(Authentication authentication) {
        return ResponseEntity.ok(settingsService.deleteProfilePhoto(authentication.getName()));
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody PasswordChangeRequest request) {
        settingsService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
