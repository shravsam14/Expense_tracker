package com.expensetracker.controller;

import com.expensetracker.dto.CategoryBreakdownResponse;
import com.expensetracker.dto.DashboardOverviewResponse;
import com.expensetracker.dto.RecentTransactionResponse;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.UpcomingPaymentResponse;
import com.expensetracker.dto.WeeklySpendingResponse;
import com.expensetracker.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints powering the user-scoped ExpenseTracker dashboard.
 */
@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/overview")
    public ResponseEntity<DashboardOverviewResponse> overview(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getOverview(authentication.getName()));
    }

    @GetMapping("/weekly-spending")
    public ResponseEntity<WeeklySpendingResponse> weeklySpending(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getWeeklySpending(authentication.getName()));
    }

    @GetMapping("/category-breakdown")
    public ResponseEntity<CategoryBreakdownResponse> categoryBreakdown(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getCategoryBreakdown(authentication.getName()));
    }

    @GetMapping("/recent-transactions")
    public ResponseEntity<List<RecentTransactionResponse>> recentTransactions(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getRecentTransactions(authentication.getName()));
    }

    @GetMapping("/upcoming-payments")
    public ResponseEntity<List<UpcomingPaymentResponse>> upcomingPayments(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getUpcomingPayments(authentication.getName()));
    }

    @GetMapping("/savings-progress")
    public ResponseEntity<SavingsListResponse> savingsProgress(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getSavingsProgress(authentication.getName()));
    }
}
