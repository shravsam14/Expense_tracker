package com.expensetracker.controller;

import com.expensetracker.dto.PlannedTransactionRequest;
import com.expensetracker.dto.PlannedTransactionResponse;
import com.expensetracker.service.PlannerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * REST API endpoints for calendar-based planned transactions.
 */
@RestController
@RequestMapping("/api/planner")
@RequiredArgsConstructor
public class PlannerController {

    private final PlannerService plannerService;

    @PostMapping
    public ResponseEntity<PlannedTransactionResponse> create(
            Authentication authentication,
            @Valid @RequestBody PlannedTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(plannerService.create(authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<List<PlannedTransactionResponse>> list(
            Authentication authentication,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(
                plannerService.list(authentication.getName(), startDate, endDate, type, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PlannedTransactionResponse> getById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(plannerService.getById(authentication.getName(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PlannedTransactionResponse> update(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody PlannedTransactionRequest request) {
        return ResponseEntity.ok(plannerService.update(authentication.getName(), id, request));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<PlannedTransactionResponse> complete(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String requestedStatus = body != null ? body.get("status") : "COMPLETED";
        return ResponseEntity.ok(plannerService.updateStatus(authentication.getName(), id, requestedStatus));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            Authentication authentication,
            @PathVariable Long id) {
        plannerService.delete(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
