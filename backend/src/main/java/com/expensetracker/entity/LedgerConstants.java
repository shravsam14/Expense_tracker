package com.expensetracker.entity;

import java.util.List;
import java.util.Optional;

/**
 * Canonical categories and payment methods for ledger validation.
 */
public final class LedgerConstants {

    public static final List<String> EXPENSE_CATEGORIES = List.of(
            "Food",
            "Transport",
            "Shopping",
            "Education",
            "Healthcare",
            "Entertainment",
            "Bills",
            "Groceries",
            "Rent",
            "Travel",
            "Others"
    );

    public static final List<String> PAYMENT_METHODS = List.of(
            "Cash",
            "UPI",
            "Debit Card",
            "Credit Card",
            "Bank Transfer"
    );

    public static final List<String> INCOME_CATEGORIES = List.of(
            "Salary",
            "Pocket Money",
            "Freelancing",
            "Business",
            "Part-time Job",
            "Gifts",
            "Others"
    );

    public static final List<String> BUDGET_PERIODS = List.of("WEEKLY", "MONTHLY");

    public static final List<String> SAVINGS_STATUSES = List.of("ACTIVE", "COMPLETED", "PAUSED");

    public static final List<String> SAVINGS_TRANSACTION_TYPES = List.of("CONTRIBUTION", "WITHDRAWAL");

    public static final List<String> LOAN_STATUSES = List.of("ACTIVE", "CLOSED");

    public static final List<String> FAMILY_ROLES = List.of("OWNER", "ADMIN", "MEMBER");

    public static final List<String> FAMILY_INVITE_ROLES = List.of("ADMIN", "MEMBER");

    public static final List<String> PLANNED_TYPES = List.of("EXPENSE", "INCOME", "SAVINGS", "BILL", "EMI");

    public static final List<String> PLANNED_STATUSES = List.of("PLANNED", "COMPLETED", "CANCELLED");

    public static final List<String> SUPPORTED_THEMES = List.of("dark", "light");

    public static final List<String> SUPPORTED_CURRENCIES = List.of("INR", "USD", "EUR", "GBP");

    private LedgerConstants() {
    }

    public static Optional<String> normalizeAllowedValue(String rawValue, List<String> allowedValues) {
        if (rawValue == null) {
            return Optional.empty();
        }
        String trimmed = rawValue.trim();
        return allowedValues.stream()
                .filter(candidate -> candidate.equalsIgnoreCase(trimmed))
                .findFirst();
    }
}
