package com.expensetracker.controller;

import com.expensetracker.dto.SavingsGoalRequest;
import com.expensetracker.dto.SavingsGoalResponse;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.SavingsTransactionRequest;
import com.expensetracker.dto.SavingsTransactionResponse;
import com.expensetracker.service.SavingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST API endpoints for user-scoped savings goals and contribution/withdrawal transactions.
 */
@RestController
@RequestMapping("/api/savings")
@RequiredArgsConstructor
public class SavingsController {

    private final SavingsService savingsService;

    @PostMapping
    public ResponseEntity<SavingsGoalResponse> createGoal(
            Authentication authentication,
            @Valid @RequestBody SavingsGoalRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savingsService.createGoal(authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<SavingsListResponse> listGoals(Authentication authentication) {
        return ResponseEntity.ok(savingsService.listGoals(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SavingsGoalResponse> getGoalById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(savingsService.getGoalById(authentication.getName(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SavingsGoalResponse> updateGoal(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody SavingsGoalRequest request) {
        return ResponseEntity.ok(savingsService.updateGoal(authentication.getName(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGoal(
            Authentication authentication,
            @PathVariable Long id) {
        savingsService.deleteGoal(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/transactions")
    public ResponseEntity<SavingsTransactionResponse> recordTransaction(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody SavingsTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savingsService.recordTransaction(authentication.getName(), id, request));
    }

    @GetMapping("/{id}/transactions")
    public ResponseEntity<List<SavingsTransactionResponse>> getTransactions(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(savingsService.getTransactions(authentication.getName(), id));
    }
}
