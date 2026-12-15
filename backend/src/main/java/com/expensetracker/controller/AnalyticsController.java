package com.expensetracker.controller;

import com.expensetracker.dto.AnalyticsSummaryResponse;
import com.expensetracker.dto.CashflowSeriesResponse;
import com.expensetracker.dto.CategoryBreakdownResponse;
import com.expensetracker.dto.CustomRangeReportResponse;
import com.expensetracker.dto.MemberComparisonResponse;
import com.expensetracker.dto.MonthlyTrendsResponse;
import com.expensetracker.dto.SavingsTrendsResponse;
import com.expensetracker.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * REST endpoints for user-scoped financial analytics, trends, and authorized shared-family comparisons.
 */
@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/summary")
    public ResponseEntity<AnalyticsSummaryResponse> summary(
            Authentication authentication,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(analyticsService.getSummary(
                authentication.getName(), period, startDate, endDate));
    }

    @GetMapping("/income-vs-expenses")
    public ResponseEntity<CashflowSeriesResponse> incomeVsExpenses(
            Authentication authentication,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(analyticsService.getIncomeVsExpenses(
                authentication.getName(), period, startDate, endDate));
    }

    @GetMapping("/category-spending")
    public ResponseEntity<CategoryBreakdownResponse> categorySpending(
            Authentication authentication,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(analyticsService.getCategorySpending(
                authentication.getName(), period, startDate, endDate));
    }

    @GetMapping("/monthly-trends")
    public ResponseEntity<MonthlyTrendsResponse> monthlyTrends(
            Authentication authentication,
            @RequestParam(required = false) Integer months) {
        return ResponseEntity.ok(analyticsService.getMonthlyTrends(authentication.getName(), months));
    }

    @GetMapping("/savings-trends")
    public ResponseEntity<SavingsTrendsResponse> savingsTrends(Authentication authentication) {
        return ResponseEntity.ok(analyticsService.getSavingsTrends(authentication.getName()));
    }

    @GetMapping("/member-comparison")
    public ResponseEntity<MemberComparisonResponse> memberComparison(
            Authentication authentication,
            @RequestParam(required = false) Long familyId) {
        return ResponseEntity.ok(analyticsService.getMemberComparison(authentication.getName(), familyId));
    }

    @GetMapping("/custom-range")
    public ResponseEntity<CustomRangeReportResponse> customRange(
            Authentication authentication,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String reportType) {
        return ResponseEntity.ok(analyticsService.getCustomRangeReport(
                authentication.getName(), startDate, endDate, period, reportType));
    }
}
