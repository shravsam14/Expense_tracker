package com.expensetracker.service;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.BudgetRequest;
import com.expensetracker.dto.BudgetResponse;
import com.expensetracker.entity.Budget;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Manages weekly/monthly budgets and computes actual spending from real Stage B expenses.
 */
@Service
@RequiredArgsConstructor
public class BudgetService {

    private static final BigDecimal APPROACHING_THRESHOLD = new BigDecimal("80.00");
    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");

    private final BudgetRepository budgetRepository;
    private final ExpenseRepository expenseRepository;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public BudgetResponse create(String userEmail, BudgetRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        ValidatedBudget fields = validateAndNormalize(request);

        Budget budget = Budget.builder()
                .user(user)
                .name(request.getName().trim())
                .amountLimit(request.getAmountLimit())
                .period(fields.period())
                .category(fields.category())
                .startDate(request.getStartDate())
                .endDate(fields.endDate())
                .shared(request.isShared())
                .build();

        Budget saved = budgetRepository.save(budget);
        List<Expense> expenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), saved.getStartDate(), saved.getEndDate());
        return toResponse(saved, expenses);
    }

    @Transactional(readOnly = true)
    public BudgetListResponse list(String userEmail, String periodFilter) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        String trimmedPeriod = ledgerSupport.trimToNull(periodFilter);
        List<Budget> budgets;
        if (trimmedPeriod != null) {
            String normalizedPeriod = LedgerConstants.normalizeAllowedValue(
                            trimmedPeriod, LedgerConstants.BUDGET_PERIODS)
                    .orElseThrow(() -> new InvalidInputException("Invalid budget period filter."));
            budgets = budgetRepository.findByUserIdAndPeriodOrderByStartDateDescIdDesc(user.getId(), normalizedPeriod);
        } else {
            budgets = budgetRepository.findByUserIdOrderByStartDateDescIdDesc(user.getId());
        }

        if (budgets.isEmpty()) {
            return BudgetListResponse.builder()
                    .items(List.of())
                    .totalCount(0)
                    .overallBudgetLimit(BigDecimal.ZERO)
                    .categoryBudgetLimit(BigDecimal.ZERO)
                    .deduplicatedSpent(BigDecimal.ZERO)
                    .approachingCount(0)
                    .exceededCount(0)
                    .build();
        }

        LocalDate minStart = budgets.stream()
                .map(Budget::getStartDate)
                .min(LocalDate::compareTo)
                .orElseThrow();
        LocalDate maxEnd = budgets.stream()
                .map(Budget::getEndDate)
                .max(LocalDate::compareTo)
                .orElseThrow();

        List<Expense> candidateExpenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), minStart, maxEnd);

        List<BudgetResponse> items = budgets.stream()
                .map(budget -> toResponse(budget, candidateExpenses))
                .toList();

        BigDecimal overallLimit = budgets.stream()
                .filter(b -> b.getCategory() == null)
                .map(Budget::getAmountLimit)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal categoryLimit = budgets.stream()
                .filter(b -> b.getCategory() != null)
                .map(Budget::getAmountLimit)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Deduplicate expense IDs across overlapping overall and category budgets
        BigDecimal deduplicatedSpent = candidateExpenses.stream()
                .filter(expense -> budgets.stream().anyMatch(budget -> matchesBudget(expense, budget)))
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long approachingCount = items.stream()
                .filter(item -> "APPROACHING".equals(item.getAlertStatus()))
                .count();
        long exceededCount = items.stream()
                .filter(item -> "EXCEEDED".equals(item.getAlertStatus()))
                .count();

        return BudgetListResponse.builder()
                .items(items)
                .totalCount(items.size())
                .overallBudgetLimit(overallLimit)
                .categoryBudgetLimit(categoryLimit)
                .deduplicatedSpent(deduplicatedSpent)
                .approachingCount(approachingCount)
                .exceededCount(exceededCount)
                .build();
    }

    @Transactional(readOnly = true)
    public BudgetResponse getById(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Budget budget = budgetRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Budget record not found."));
        List<Expense> expenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), budget.getStartDate(), budget.getEndDate());
        return toResponse(budget, expenses);
    }

    @Transactional
    public BudgetResponse update(String userEmail, Long id, BudgetRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Budget budget = budgetRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Budget record not found."));

        ValidatedBudget fields = validateAndNormalize(request);
        budget.setName(request.getName().trim());
        budget.setAmountLimit(request.getAmountLimit());
        budget.setPeriod(fields.period());
        budget.setCategory(fields.category());
        budget.setStartDate(request.getStartDate());
        budget.setEndDate(fields.endDate());
        budget.setShared(request.isShared());

        Budget saved = budgetRepository.save(budget);
        List<Expense> expenses = expenseRepository.findByUserIdAndTransactionDateBetween(
                user.getId(), saved.getStartDate(), saved.getEndDate());
        return toResponse(saved, expenses);
    }

    @Transactional
    public void delete(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Budget budget = budgetRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Budget record not found."));
        budgetRepository.delete(budget);
    }

    private ValidatedBudget validateAndNormalize(BudgetRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();

        String period = LedgerConstants.normalizeAllowedValue(
                        request.getPeriod(), LedgerConstants.BUDGET_PERIODS)
                .orElse(null);
        if (period == null) {
            errors.put("period", "Budget period must be WEEKLY or MONTHLY.");
        }

        String rawCategory = ledgerSupport.trimToNull(request.getCategory());
        String category = null;
        if (rawCategory != null) {
            category = LedgerConstants.normalizeAllowedValue(rawCategory, LedgerConstants.EXPENSE_CATEGORIES)
                    .orElse(null);
            if (category == null) {
                errors.put("category", "Unsupported expense category for budget.");
            }
        }

        LocalDate startDate = request.getStartDate();
        LocalDate endDate = request.getEndDate();
        if (endDate == null && startDate != null && period != null) {
            endDate = "WEEKLY".equals(period)
                    ? startDate.plusDays(6)
                    : startDate.plusMonths(1).minusDays(1);
        } else if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            errors.put("endDate", "End date cannot be before start date.");
        }

        if (!errors.isEmpty()) {
            throw new InvalidInputException("Validation failed for budget payload.", errors);
        }

        return new ValidatedBudget(period, category, endDate);
    }

    private boolean matchesBudget(Expense expense, Budget budget) {
        LocalDate date = expense.getTransactionDate();
        boolean inDateRange = !date.isBefore(budget.getStartDate()) && !date.isAfter(budget.getEndDate());
        if (!inDateRange) {
            return false;
        }
        return budget.getCategory() == null || budget.getCategory().equalsIgnoreCase(expense.getCategory());
    }

    private BudgetResponse toResponse(Budget budget, List<Expense> candidateExpenses) {
        BigDecimal spent = candidateExpenses.stream()
                .filter(expense -> matchesBudget(expense, budget))
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal limit = budget.getAmountLimit();
        BigDecimal diff = limit.subtract(spent);
        BigDecimal remaining = diff.compareTo(BigDecimal.ZERO) > 0 ? diff : BigDecimal.ZERO;
        BigDecimal overBudget = diff.compareTo(BigDecimal.ZERO) < 0 ? diff.abs() : BigDecimal.ZERO;

        BigDecimal percentageUsed = limit.compareTo(BigDecimal.ZERO) > 0
                ? spent.multiply(ONE_HUNDRED).divide(limit, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        String alertStatus;
        if (spent.compareTo(limit) > 0) {
            alertStatus = "EXCEEDED";
        } else if (percentageUsed.compareTo(APPROACHING_THRESHOLD) >= 0) {
            alertStatus = "APPROACHING";
        } else {
            alertStatus = "ON_TRACK";
        }

        return BudgetResponse.builder()
                .id(budget.getId())
                .name(budget.getName())
                .amountLimit(limit)
                .period(budget.getPeriod())
                .category(budget.getCategory())
                .overall(budget.getCategory() == null)
                .shared(budget.isShared())
                .startDate(budget.getStartDate())
                .endDate(budget.getEndDate())
                .spentAmount(spent)
                .remainingAmount(remaining)
                .overBudgetAmount(overBudget)
                .percentageUsed(percentageUsed)
                .alertStatus(alertStatus)
                .createdAt(budget.getCreatedAt())
                .updatedAt(budget.getUpdatedAt())
                .build();
    }

    private record ValidatedBudget(String period, String category, LocalDate endDate) {
    }
}
