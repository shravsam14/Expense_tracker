package com.expensetracker.service;

import com.expensetracker.dto.IncomeListResponse;
import com.expensetracker.dto.IncomeRequest;
import com.expensetracker.dto.IncomeResponse;
import com.expensetracker.entity.Income;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.IncomeRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * User-isolated business logic for managing income records.
 */
@Service
@RequiredArgsConstructor
public class IncomeService {

    private final IncomeRepository incomeRepository;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public IncomeResponse create(String userEmail, IncomeRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        String category = validateCategory(request.getCategory());

        Income income = Income.builder()
                .user(user)
                .amount(request.getAmount())
                .category(category)
                .description(request.getDescription().trim())
                .incomeDate(request.getIncomeDate())
                .sourceName(ledgerSupport.trimToNull(request.getSourceName()))
                .build();

        return toResponse(incomeRepository.save(income));
    }

    @Transactional(readOnly = true)
    public IncomeListResponse list(
            String userEmail,
            String category,
            LocalDate startDate,
            LocalDate endDate,
            String search,
            String sortBy,
            String sortDir) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        ledgerSupport.validateDateRange(startDate, endDate);

        String trimmedCategory = ledgerSupport.trimToNull(category);
        String normalizedCategory = null;
        if (trimmedCategory != null) {
            normalizedCategory = LedgerConstants.normalizeAllowedValue(
                            trimmedCategory, LedgerConstants.INCOME_CATEGORIES)
                    .orElseThrow(() -> new InvalidInputException("Invalid filter value for 'category'."));
        }

        String trimmedSearch = ledgerSupport.trimToNull(search);
        final String filterCategory = normalizedCategory;

        Specification<Income> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), user.getId()));

            if (filterCategory != null) {
                predicates.add(cb.equal(root.get("category"), filterCategory));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("incomeDate"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("incomeDate"), endDate));
            }
            if (trimmedSearch != null) {
                predicates.add(cb.like(
                        cb.lower(root.get("description")),
                        ledgerSupport.toContainsPattern(trimmedSearch),
                        '\\'));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Sort sort = ledgerSupport.resolveSort(sortBy, sortDir, "incomeDate");
        List<Income> incomes = incomeRepository.findAll(spec, sort);

        BigDecimal filteredTotal = incomes.stream()
                .map(Income::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal overallTotal = incomeRepository.sumAmountByUserId(user.getId());

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());
        BigDecimal currentMonthTotal = incomeRepository.sumAmountByUserIdAndDateBetween(
                user.getId(), monthStart, monthEnd);

        return IncomeListResponse.builder()
                .items(incomes.stream().map(this::toResponse).toList())
                .totalCount(incomes.size())
                .filteredTotal(filteredTotal)
                .overallTotal(overallTotal)
                .currentMonthTotal(currentMonthTotal)
                .build();
    }

    @Transactional(readOnly = true)
    public IncomeResponse getById(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Income income = incomeRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Income record not found."));
        return toResponse(income);
    }

    @Transactional
    public IncomeResponse update(String userEmail, Long id, IncomeRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Income income = incomeRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Income record not found."));

        String category = validateCategory(request.getCategory());
        income.setAmount(request.getAmount());
        income.setCategory(category);
        income.setDescription(request.getDescription().trim());
        income.setIncomeDate(request.getIncomeDate());
        income.setSourceName(ledgerSupport.trimToNull(request.getSourceName()));

        return toResponse(incomeRepository.save(income));
    }

    @Transactional
    public void delete(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Income income = incomeRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Income record not found."));
        incomeRepository.delete(income);
    }

    private String validateCategory(String rawCategory) {
        return LedgerConstants.normalizeAllowedValue(rawCategory, LedgerConstants.INCOME_CATEGORIES)
                .orElseThrow(() -> new InvalidInputException(
                        "Validation failed for income payload.",
                        Map.of("category", "Unsupported income category.")));
    }

    private IncomeResponse toResponse(Income income) {
        return IncomeResponse.builder()
                .id(income.getId())
                .amount(income.getAmount())
                .category(income.getCategory())
                .description(income.getDescription())
                .incomeDate(income.getIncomeDate())
                .sourceName(income.getSourceName())
                .createdAt(income.getCreatedAt())
                .updatedAt(income.getUpdatedAt())
                .build();
    }
}
