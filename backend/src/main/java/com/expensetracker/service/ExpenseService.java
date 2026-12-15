package com.expensetracker.service;

import com.expensetracker.dto.ExpenseListResponse;
import com.expensetracker.dto.ExpenseRequest;
import com.expensetracker.dto.ExpenseResponse;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.ExpenseRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * User-isolated business logic for managing expense transactions.
 */
@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public ExpenseResponse create(String userEmail, ExpenseRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        ValidatedFields fields = validateAndNormalize(request);

        Expense expense = Expense.builder()
                .user(user)
                .amount(request.getAmount())
                .category(fields.category())
                .description(request.getDescription().trim())
                .transactionDate(request.getTransactionDate())
                .paymentMethod(fields.paymentMethod())
                .personName(ledgerSupport.trimToNull(request.getPersonName()))
                .shared(request.isShared())
                .build();

        return toResponse(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public ExpenseListResponse list(
            String userEmail,
            String category,
            String paymentMethod,
            LocalDate startDate,
            LocalDate endDate,
            String search,
            String sortBy,
            String sortDir) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        ledgerSupport.validateDateRange(startDate, endDate);

        String normalizedCategory = normalizeFilter(category, LedgerConstants.EXPENSE_CATEGORIES, "category");
        String normalizedPaymentMethod = normalizeFilter(paymentMethod, LedgerConstants.PAYMENT_METHODS, "paymentMethod");
        String trimmedSearch = ledgerSupport.trimToNull(search);

        Specification<Expense> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), user.getId()));

            if (normalizedCategory != null) {
                predicates.add(cb.equal(root.get("category"), normalizedCategory));
            }
            if (normalizedPaymentMethod != null) {
                predicates.add(cb.equal(root.get("paymentMethod"), normalizedPaymentMethod));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("transactionDate"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("transactionDate"), endDate));
            }
            if (trimmedSearch != null) {
                predicates.add(cb.like(
                        cb.lower(root.get("description")),
                        ledgerSupport.toContainsPattern(trimmedSearch),
                        '\\'));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Sort sort = ledgerSupport.resolveSort(sortBy, sortDir, "transactionDate");
        List<Expense> expenses = expenseRepository.findAll(spec, sort);

        BigDecimal filteredTotal = expenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal overallTotal = expenseRepository.sumAmountByUserId(user.getId());

        return ExpenseListResponse.builder()
                .items(expenses.stream().map(this::toResponse).toList())
                .totalCount(expenses.size())
                .filteredTotal(filteredTotal)
                .overallTotal(overallTotal)
                .build();
    }

    @Transactional(readOnly = true)
    public ExpenseResponse getById(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Expense expense = expenseRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense record not found."));
        return toResponse(expense);
    }

    @Transactional
    public ExpenseResponse update(String userEmail, Long id, ExpenseRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Expense expense = expenseRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense record not found."));

        ValidatedFields fields = validateAndNormalize(request);
        expense.setAmount(request.getAmount());
        expense.setCategory(fields.category());
        expense.setDescription(request.getDescription().trim());
        expense.setTransactionDate(request.getTransactionDate());
        expense.setPaymentMethod(fields.paymentMethod());
        expense.setPersonName(ledgerSupport.trimToNull(request.getPersonName()));
        expense.setShared(request.isShared());

        return toResponse(expenseRepository.save(expense));
    }

    @Transactional
    public void delete(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Expense expense = expenseRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense record not found."));
        expenseRepository.delete(expense);
    }

    private ValidatedFields validateAndNormalize(ExpenseRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();

        String category = LedgerConstants.normalizeAllowedValue(
                        request.getCategory(), LedgerConstants.EXPENSE_CATEGORIES)
                .orElse(null);
        if (category == null) {
            errors.put("category", "Unsupported expense category.");
        }

        String paymentMethod = LedgerConstants.normalizeAllowedValue(
                        request.getPaymentMethod(), LedgerConstants.PAYMENT_METHODS)
                .orElse(null);
        if (paymentMethod == null) {
            errors.put("paymentMethod", "Unsupported payment method.");
        }

        if (!errors.isEmpty()) {
            throw new InvalidInputException("Validation failed for expense payload.", errors);
        }

        return new ValidatedFields(category, paymentMethod);
    }

    private String normalizeFilter(String value, List<String> allowed, String paramName) {
        String trimmed = ledgerSupport.trimToNull(value);
        if (trimmed == null) {
            return null;
        }
        return LedgerConstants.normalizeAllowedValue(trimmed, allowed)
                .orElseThrow(() -> new InvalidInputException("Invalid filter value for '" + paramName + "'."));
    }

    private ExpenseResponse toResponse(Expense expense) {
        return ExpenseResponse.builder()
                .id(expense.getId())
                .amount(expense.getAmount())
                .category(expense.getCategory())
                .description(expense.getDescription())
                .transactionDate(expense.getTransactionDate())
                .paymentMethod(expense.getPaymentMethod())
                .personName(expense.getPersonName())
                .shared(expense.isShared())
                .createdAt(expense.getCreatedAt())
                .updatedAt(expense.getUpdatedAt())
                .build();
    }

    private record ValidatedFields(String category, String paymentMethod) {
    }
}
