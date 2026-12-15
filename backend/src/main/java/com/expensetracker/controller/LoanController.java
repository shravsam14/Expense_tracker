package com.expensetracker.controller;

import com.expensetracker.dto.EmiPaymentRequest;
import com.expensetracker.dto.EmiPaymentResponse;
import com.expensetracker.dto.LoanListResponse;
import com.expensetracker.dto.LoanRequest;
import com.expensetracker.dto.LoanResponse;
import com.expensetracker.service.LoanService;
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
 * REST API endpoints for user-scoped loans and confirmed EMI payments.
 */
@RestController
@RequestMapping("/api/loans")
@RequiredArgsConstructor
public class LoanController {

    private final LoanService loanService;

    @PostMapping
    public ResponseEntity<LoanResponse> create(
            Authentication authentication,
            @Valid @RequestBody LoanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(loanService.create(authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<LoanListResponse> list(Authentication authentication) {
        return ResponseEntity.ok(loanService.list(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<LoanResponse> getById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(loanService.getById(authentication.getName(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LoanResponse> update(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody LoanRequest request) {
        return ResponseEntity.ok(loanService.update(authentication.getName(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            Authentication authentication,
            @PathVariable Long id) {
        loanService.delete(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/payments")
    public ResponseEntity<EmiPaymentResponse> recordPayment(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody EmiPaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(loanService.recordPayment(authentication.getName(), id, request));
    }

    @GetMapping("/{id}/payments")
    public ResponseEntity<List<EmiPaymentResponse>> getPayments(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(loanService.getPayments(authentication.getName(), id));
    }
}
