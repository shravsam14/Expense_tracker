package com.expensetracker.controller;

import com.expensetracker.dto.AcceptInvitationRequest;
import com.expensetracker.dto.FamilyDetailResponse;
import com.expensetracker.dto.FamilyInvitationResponse;
import com.expensetracker.dto.FamilyInviteRequest;
import com.expensetracker.dto.FamilyMemberResponse;
import com.expensetracker.dto.FamilyRequest;
import com.expensetracker.dto.FamilySummaryResponse;
import com.expensetracker.dto.TransferOwnershipRequest;
import com.expensetracker.dto.UpdateMemberRoleRequest;
import com.expensetracker.service.FamilyService;
import com.expensetracker.service.SettingsService.ProfilePhotoPayload;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for family workspaces, role-based membership, and invitations.
 */
@RestController
@RequestMapping("/api/family")
@RequiredArgsConstructor
public class FamilyController {

    private final FamilyService familyService;

    @PostMapping
    public ResponseEntity<FamilySummaryResponse> createFamily(
            Authentication authentication,
            @Valid @RequestBody FamilyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(familyService.createFamily(authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<List<FamilySummaryResponse>> listMyFamilies(Authentication authentication) {
        return ResponseEntity.ok(familyService.listMyFamilies(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<FamilyDetailResponse> getFamilyDetail(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(familyService.getFamilyDetail(authentication.getName(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<FamilySummaryResponse> updateFamily(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody FamilyRequest request) {
        return ResponseEntity.ok(familyService.updateFamily(authentication.getName(), id, request));
    }

    @PostMapping("/{id}/invitations")
    public ResponseEntity<FamilyInvitationResponse> inviteMember(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody FamilyInviteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(familyService.inviteMember(authentication.getName(), id, request));
    }

    @GetMapping("/invitations/mine")
    public ResponseEntity<List<FamilyInvitationResponse>> listMyInvitations(Authentication authentication) {
        return ResponseEntity.ok(familyService.listMyPendingInvitations(authentication.getName()));
    }

    @PostMapping("/invitations/accept")
    public ResponseEntity<FamilySummaryResponse> acceptInvitation(
            Authentication authentication,
            @RequestBody AcceptInvitationRequest request) {
        return ResponseEntity.ok(familyService.acceptInvitation(authentication.getName(), request));
    }

    @PostMapping("/invitations/{invitationId}/reject")
    public ResponseEntity<Void> rejectInvitation(
            Authentication authentication,
            @PathVariable Long invitationId) {
        familyService.rejectInvitation(authentication.getName(), invitationId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/members")
    public ResponseEntity<List<FamilyMemberResponse>> listMembers(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(familyService.listMembers(authentication.getName(), id));
    }

    @GetMapping("/{id}/members/{memberId}/photo")
    public ResponseEntity<Resource> getMemberPhoto(
            Authentication authentication,
            @PathVariable Long id,
            @PathVariable Long memberId) {
        ProfilePhotoPayload payload = familyService.getMemberPhoto(authentication.getName(), id, memberId);
        return ResponseEntity.ok()
                .contentType(payload.mediaType())
                .cacheControl(CacheControl.noStore())
                .body(payload.resource());
    }

    @PatchMapping("/{id}/members/{memberId}/role")
    public ResponseEntity<FamilyMemberResponse> updateMemberRole(
            Authentication authentication,
            @PathVariable Long id,
            @PathVariable Long memberId,
            @Valid @RequestBody UpdateMemberRoleRequest request) {
        return ResponseEntity.ok(
                familyService.updateMemberRole(authentication.getName(), id, memberId, request.getRole()));
    }

    @PostMapping("/{id}/leave")
    public ResponseEntity<Void> leaveFamily(
            Authentication authentication,
            @PathVariable Long id) {
        familyService.leaveFamily(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/transfer-ownership")
    public ResponseEntity<FamilySummaryResponse> transferOwnership(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody TransferOwnershipRequest request) {
        return ResponseEntity.ok(
                familyService.transferOwnership(authentication.getName(), id, request.getNewOwnerMemberId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFamily(
            Authentication authentication,
            @PathVariable Long id) {
        familyService.deleteFamily(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/members/{memberId}")
    public ResponseEntity<Void> removeMember(
            Authentication authentication,
            @PathVariable Long id,
            @PathVariable Long memberId) {
        familyService.removeMember(authentication.getName(), id, memberId);
        return ResponseEntity.noContent().build();
    }
}
