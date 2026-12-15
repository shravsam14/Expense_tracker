package com.expensetracker.exception;

import lombok.Getter;

import java.util.Map;

/**
 * Raised when request input fails domain-level validation.
 */
@Getter
public class InvalidInputException extends RuntimeException {

    private final Map<String, String> fieldErrors;

    public InvalidInputException(String message) {
        super(message);
        this.fieldErrors = null;
    }

    public InvalidInputException(String message, Map<String, String> fieldErrors) {
        super(message);
        this.fieldErrors = fieldErrors;
    }
}
