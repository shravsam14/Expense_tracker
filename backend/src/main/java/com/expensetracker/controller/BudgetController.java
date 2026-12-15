package com.expensetracker.controller;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.BudgetRequest;
import com.expensetracker.dto.BudgetResponse;
import com.expensetracker.service.BudgetService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST API endpoints for user-scoped weekly and monthly budgets.
 */
@RestController
@RequestMapping("/api/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService budgetService;

    @PostMapping
    public ResponseEntity<BudgetResponse> create(
            Authentication authentication,
            @Valid @RequestBody BudgetRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(budgetService.create(authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<BudgetListResponse> list(
            Authentication authentication,
            @RequestParam(required = false) String period) {
        return ResponseEntity.ok(budgetService.list(authentication.getName(), period));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BudgetResponse> getById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(budgetService.getById(authentication.getName(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BudgetResponse> update(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody BudgetRequest request) {
        return ResponseEntity.ok(budgetService.update(authentication.getName(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            Authentication authentication,
            @PathVariable Long id) {
        budgetService.delete(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
