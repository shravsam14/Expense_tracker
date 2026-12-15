package com.expensetracker.service;

import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Locale;

/**
 * Shared user-resolution, date-range, search-escaping, and sorting utilities for ledger services.
 */
@Component
@RequiredArgsConstructor
public class LedgerSupport {

    private final UserRepository userRepository;

    public User requireUserByEmail(String email) {
        String normalized = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        return userRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user account was not found."));
    }

    public void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new InvalidInputException("Start date cannot be after end date.");
        }
    }

    public Sort resolveSort(String sortBy, String sortDir, String dateProperty) {
        String field = "amount".equalsIgnoreCase(sortBy) ? "amount" : dateProperty;
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, field).and(Sort.by(Sort.Direction.DESC, "id"));
    }

    public String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public String toContainsPattern(String rawSearch) {
        String escaped = rawSearch.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
