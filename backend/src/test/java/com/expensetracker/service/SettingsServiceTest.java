package com.expensetracker.service;

import com.expensetracker.dto.NotificationPreferencesDto;
import com.expensetracker.dto.PasswordChangeRequest;
import com.expensetracker.dto.UserProfileRequest;
import com.expensetracker.dto.UserProfileResponse;
import com.expensetracker.dto.UserSettingsRequest;
import com.expensetracker.dto.UserSettingsResponse;
import com.expensetracker.entity.User;
import com.expensetracker.entity.UserProfile;
import com.expensetracker.entity.UserSettings;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.repository.UserProfileRepository;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.repository.UserSettingsRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SettingsServiceTest {

    @Mock private UserSettingsRepository settingsRepository;
    @Mock private UserProfileRepository profileRepository;
    @Mock private UserRepository userRepository;

    @TempDir Path tempDir;

    private PasswordEncoder passwordEncoder;
    private SettingsService settingsService;
    private User user;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        settingsService = new SettingsService(
                settingsRepository, profileRepository, userRepository,
                passwordEncoder, new LedgerSupport(userRepository), new ObjectMapper());
        settingsService.setProfileUploadDirForTesting(tempDir.toString());

        user = User.builder()
                .id(1L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .password(passwordEncoder.encode("OldPass123!"))
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void updateSettingsPersistsThemeCurrencyAndNotificationPreferences() {
        UserSettings existing = UserSettings.builder()
                .id(1L).user(user).preferredTheme("dark").preferredCurrency("INR")
                .notificationPreferences("{}").build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(settingsRepository.findByUserId(1L)).thenReturn(Optional.of(existing));
        when(settingsRepository.save(any(UserSettings.class))).thenAnswer(inv -> inv.getArgument(0));

        UserSettingsRequest req = new UserSettingsRequest();
        req.setPreferredTheme("light");
        req.setPreferredCurrency("usd");
        req.setNotificationPreferences(NotificationPreferencesDto.builder()
                .budgetAlerts(true).emiReminders(false).billReminders(true).savingsMilestones(true).build());

        UserSettingsResponse res = settingsService.updateSettings("alex@example.com", req);

        assertThat(res.getPreferredTheme()).isEqualTo("light");
        assertThat(res.getPreferredCurrency()).isEqualTo("USD");
        assertThat(res.getNotificationPreferences().isEmiReminders()).isFalse();
    }

    @Test
    void updateProfileUpdatesNamesWithoutAcceptingExternalUrls() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));

        UserProfileRequest good = new UserProfileRequest();
        good.setFullName("Alex M.");
        good.setDisplayName("Alex");

        when(profileRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(profileRepository.save(any(UserProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        UserProfileResponse res = settingsService.updateProfile("alex@example.com", good);
        assertThat(res.getFullName()).isEqualTo("Alex M.");
        assertThat(res.getDisplayName()).isEqualTo("Alex");
        assertThat(res.getEmail()).isEqualTo("alex@example.com");
        assertThat(res.getProfilePhotoUrl()).isNull();
    }

    @Test
    void uploadAndDeleteProfilePhotoValidatesMagicBytesSizeAndSafeStorage() throws Exception {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));

        MockMultipartFile spoofedFile = new MockMultipartFile(
                "file", "avatar.png", "image/png", "not-an-image".getBytes());
        assertThatThrownBy(() -> settingsService.uploadProfilePhoto("alex@example.com", spoofedFile))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("Invalid image content");

        byte[] pngHeader = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01};
        MockMultipartFile validPng = new MockMultipartFile(
                "file", "../evil-name.png", "image/png", pngHeader);

        UserProfile savedHolder = UserProfile.builder().id(9L).user(user).build();
        when(profileRepository.findByUserId(1L)).thenReturn(Optional.of(savedHolder));
        when(profileRepository.save(any(UserProfile.class))).thenAnswer(inv -> {
            UserProfile p = inv.getArgument(0);
            p.setUpdatedAt(Instant.now());
            return p;
        });

        UserProfileResponse uploaded = settingsService.uploadProfilePhoto("alex@example.com", validPng);
        assertThat(uploaded.getProfilePhotoUrl()).startsWith("/api/settings/profile/photo?v=");
        assertThat(savedHolder.getProfilePhotoUrl()).startsWith("local:user-1-").endsWith(".png");
        String storedName = savedHolder.getProfilePhotoUrl().substring("local:".length());
        assertThat(Files.exists(tempDir.resolve(storedName))).isTrue();

        SettingsService.ProfilePhotoPayload payload = settingsService.getProfilePhoto("alex@example.com");
        assertThat(payload.resource().exists()).isTrue();

        UserProfileResponse deleted = settingsService.deleteProfilePhoto("alex@example.com");
        assertThat(deleted.getProfilePhotoUrl()).isNull();
        assertThat(Files.exists(tempDir.resolve(storedName))).isFalse();
    }

    @Test
    void changePasswordRequiresValidCurrentPasswordAndHashesNewPassword() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));

        PasswordChangeRequest wrong = new PasswordChangeRequest();
        wrong.setCurrentPassword("WrongPass!");
        wrong.setNewPassword("NewPass456!");

        assertThatThrownBy(() -> settingsService.changePassword("alex@example.com", wrong))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("Current password is incorrect");

        PasswordChangeRequest valid = new PasswordChangeRequest();
        valid.setCurrentPassword("OldPass123!");
        valid.setNewPassword("NewPass456!");

        settingsService.changePassword("alex@example.com", valid);
        verify(userRepository).save(user);
        assertThat(passwordEncoder.matches("NewPass456!", user.getPassword())).isTrue();
    }
}
