package com.expensetracker.service;

import com.expensetracker.dto.NotificationPreferencesDto;
import com.expensetracker.dto.PasswordChangeRequest;
import com.expensetracker.dto.UserProfileRequest;
import com.expensetracker.dto.UserProfileResponse;
import com.expensetracker.dto.UserSettingsRequest;
import com.expensetracker.dto.UserSettingsResponse;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.User;
import com.expensetracker.entity.UserProfile;
import com.expensetracker.entity.UserSettings;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.UserProfileRepository;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.repository.UserSettingsRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Manages persisted user preferences, extended profile details, device photo uploads, and secure password changes.
 */
@Service
@RequiredArgsConstructor
public class SettingsService {

    public static final long MAX_PROFILE_PHOTO_BYTES = 2L * 1024L * 1024L;
    private static final String STORED_PREFIX = "local:";
    private static final Pattern SAFE_FILENAME_PATTERN =
            Pattern.compile("^user-\\d+-[a-f0-9-]+\\.(jpg|png)$");
    private static final Set<String> ALLOWED_CONTENT_TYPES =
            Set.of("image/jpeg", "image/jpg", "image/png");
    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of("jpg", "jpeg", "png");

    private final UserSettingsRepository userSettingsRepository;
    private final UserProfileRepository userProfileRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LedgerSupport ledgerSupport;
    private final ObjectMapper objectMapper;

    @Value("${app.upload.profile-dir:uploads/profile-photos}")
    private String profileUploadDir = "uploads/profile-photos";

    void setProfileUploadDirForTesting(String profileUploadDir) {
        this.profileUploadDir = profileUploadDir;
    }

    @Transactional
    public UserSettingsResponse getSettings(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        UserSettings settings = getOrCreateSettings(user);
        return toSettingsResponse(settings);
    }

    @Transactional
    public UserSettingsResponse updateSettings(String userEmail, UserSettingsRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Map<String, String> errors = new LinkedHashMap<>();

        String theme = LedgerConstants.normalizeAllowedValue(
                        request.getPreferredTheme(), LedgerConstants.SUPPORTED_THEMES)
                .map(s -> s.toLowerCase(Locale.ROOT))
                .orElse(null);
        if (theme == null) {
            errors.put("preferredTheme", "Theme must be dark or light.");
        }

        String currency = LedgerConstants.normalizeAllowedValue(
                        request.getPreferredCurrency(), LedgerConstants.SUPPORTED_CURRENCIES)
                .map(s -> s.toUpperCase(Locale.ROOT))
                .orElse(null);
        if (currency == null) {
            errors.put("preferredCurrency", "Unsupported currency code.");
        }

        if (!errors.isEmpty()) {
            throw new InvalidInputException("Validation failed for settings.", errors);
        }

        NotificationPreferencesDto prefs = request.getNotificationPreferences() != null
                ? request.getNotificationPreferences()
                : new NotificationPreferencesDto();

        UserSettings settings = getOrCreateSettings(user);
        settings.setPreferredTheme(theme);
        settings.setPreferredCurrency(currency);
        settings.setNotificationPreferences(serializePrefs(prefs));

        return toSettingsResponse(userSettingsRepository.save(settings));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        UserProfile profile = userProfileRepository.findByUserId(user.getId()).orElse(null);
        return toProfileResponse(user, profile);
    }

    @Transactional
    public UserProfileResponse updateProfile(String userEmail, UserProfileRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        user.setFullName(request.getFullName().trim());
        userRepository.save(user);

        UserProfile profile = userProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> UserProfile.builder().user(user).build());
        profile.setDisplayName(ledgerSupport.trimToNull(request.getDisplayName()));

        UserProfile savedProfile = userProfileRepository.save(profile);
        return toProfileResponse(user, savedProfile);
    }

    @Transactional
    public UserProfileResponse uploadProfilePhoto(String userEmail, MultipartFile file) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        if (file == null || file.isEmpty()) {
            throw new InvalidInputException(
                    "Please choose an image file to upload.",
                    Map.of("file", "Image file is required."));
        }
        if (file.getSize() > MAX_PROFILE_PHOTO_BYTES) {
            throw new InvalidInputException(
                    "Profile photo must be 2 MB or smaller.",
                    Map.of("file", "Maximum allowed file size is 2 MB."));
        }

        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank()
                && !ALLOWED_CONTENT_TYPES.contains(contentType.trim().toLowerCase(Locale.ROOT))) {
            throw new InvalidInputException(
                    "Only JPG, JPEG, and PNG images are supported.",
                    Map.of("file", "Unsupported image MIME type."));
        }

        String originalName = file.getOriginalFilename();
        if (originalName != null && originalName.contains(".")) {
            String ext = originalName.substring(originalName.lastIndexOf('.') + 1)
                    .trim().toLowerCase(Locale.ROOT);
            if (!ALLOWED_EXTENSIONS.contains(ext)) {
                throw new InvalidInputException(
                        "Only JPG, JPEG, and PNG images are supported.",
                        Map.of("file", "Unsupported image file extension."));
            }
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new InvalidInputException("Unable to read uploaded image file.");
        }

        DetectedImage detected = detectImageFormat(bytes);
        if (detected == null) {
            throw new InvalidInputException(
                    "Invalid image content. Please upload a valid JPG, JPEG, or PNG file.",
                    Map.of("file", "File bytes do not match a valid JPG or PNG image."));
        }

        String safeFilename = "user-" + user.getId() + "-" + UUID.randomUUID() + "." + detected.extension();
        Path uploadRoot = resolveUploadRoot();
        Path targetPath = uploadRoot.resolve(safeFilename).normalize();
        if (!targetPath.startsWith(uploadRoot)) {
            throw new IllegalStateException("Invalid storage path resolution.");
        }

        try {
            Files.createDirectories(uploadRoot);
            Files.write(targetPath, bytes);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded profile photo.", ex);
        }

        UserProfile profile = userProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> UserProfile.builder().user(user).build());
        String previousStoredRef = profile.getProfilePhotoUrl();
        profile.setProfilePhotoUrl(STORED_PREFIX + safeFilename);
        UserProfile savedProfile = userProfileRepository.save(profile);

        deleteStoredPhotoIfLocal(uploadRoot, previousStoredRef);
        return toProfileResponse(user, savedProfile);
    }

    @Transactional(readOnly = true)
    public ProfilePhotoPayload getProfilePhoto(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        return getProfilePhotoByUserId(user.getId());
    }

    @Transactional(readOnly = true)
    public ProfilePhotoPayload getProfilePhotoByUserId(Long userId) {
        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Profile photo not found."));

        String filename = extractSafeFilename(profile.getProfilePhotoUrl());
        if (filename == null) {
            throw new ResourceNotFoundException("Profile photo not found.");
        }

        Path uploadRoot = resolveUploadRoot();
        Path filePath = uploadRoot.resolve(filename).normalize();
        if (!filePath.startsWith(uploadRoot) || !Files.isRegularFile(filePath)) {
            throw new ResourceNotFoundException("Profile photo not found.");
        }

        MediaType mediaType = filename.endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;
        return new ProfilePhotoPayload(new PathResource(filePath), mediaType);
    }

    @Transactional
    public UserProfileResponse deleteProfilePhoto(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        UserProfile profile = userProfileRepository.findByUserId(user.getId()).orElse(null);
        if (profile != null && profile.getProfilePhotoUrl() != null) {
            deleteStoredPhotoIfLocal(resolveUploadRoot(), profile.getProfilePhotoUrl());
            profile.setProfilePhotoUrl(null);
            profile = userProfileRepository.save(profile);
        }
        return toProfileResponse(user, profile);
    }

    @Transactional
    public void changePassword(String userEmail, PasswordChangeRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new InvalidInputException(
                    "Current password is incorrect.",
                    Map.of("currentPassword", "Current password is incorrect."));
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new InvalidInputException(
                    "New password must differ from your current password.",
                    Map.of("newPassword", "Choose a new password different from your current password."));
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    public UserSettings getOrCreateSettings(User user) {
        return userSettingsRepository.findByUserId(user.getId())
                .orElseGet(() -> userSettingsRepository.save(UserSettings.builder()
                        .user(user)
                        .preferredTheme("dark")
                        .preferredCurrency("INR")
                        .notificationPreferences(serializePrefs(new NotificationPreferencesDto()))
                        .build()));
    }

    public NotificationPreferencesDto parsePrefs(String json) {
        if (json == null || json.isBlank()) {
            return new NotificationPreferencesDto();
        }
        try {
            return objectMapper.readValue(json, NotificationPreferencesDto.class);
        } catch (JsonProcessingException ex) {
            return new NotificationPreferencesDto();
        }
    }

    private Path resolveUploadRoot() {
        return Paths.get(profileUploadDir).toAbsolutePath().normalize();
    }

    private String extractSafeFilename(String storedValue) {
        if (storedValue == null || !storedValue.startsWith(STORED_PREFIX)) {
            return null;
        }
        String candidate = storedValue.substring(STORED_PREFIX.length()).trim();
        return SAFE_FILENAME_PATTERN.matcher(candidate).matches() ? candidate : null;
    }

    private void deleteStoredPhotoIfLocal(Path uploadRoot, String storedValue) {
        String filename = extractSafeFilename(storedValue);
        if (filename == null) {
            return;
        }
        Path oldFile = uploadRoot.resolve(filename).normalize();
        if (oldFile.startsWith(uploadRoot)) {
            try {
                Files.deleteIfExists(oldFile);
            } catch (IOException ignored) {
                // Non-fatal cleanup failure
            }
        }
    }

    private DetectedImage detectImageFormat(byte[] bytes) {
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return new DetectedImage("png");
        }
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return new DetectedImage("jpg");
        }
        return null;
    }

    private String serializePrefs(NotificationPreferencesDto prefs) {
        try {
            return objectMapper.writeValueAsString(prefs);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Unable to serialize notification preferences", ex);
        }
    }

    private UserSettingsResponse toSettingsResponse(UserSettings settings) {
        return UserSettingsResponse.builder()
                .preferredTheme(settings.getPreferredTheme())
                .preferredCurrency(settings.getPreferredCurrency())
                .notificationPreferences(parsePrefs(settings.getNotificationPreferences()))
                .build();
    }

    private UserProfileResponse toProfileResponse(User user, UserProfile profile) {
        String safeFile = profile != null ? extractSafeFilename(profile.getProfilePhotoUrl()) : null;
        String publicPhotoApiUrl = safeFile != null
                ? "/api/settings/profile/photo?v=" + (profile.getUpdatedAt() != null
                        ? profile.getUpdatedAt().toEpochMilli()
                        : System.currentTimeMillis())
                : null;

        return UserProfileResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .displayName(profile != null ? profile.getDisplayName() : null)
                .email(user.getEmail())
                .profilePhotoUrl(publicPhotoApiUrl)
                .createdAt(user.getCreatedAt())
                .build();
    }

    private record DetectedImage(String extension) {
    }

    public record ProfilePhotoPayload(Resource resource, MediaType mediaType) {
    }
}
