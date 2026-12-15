package com.expensetracker.exception;

/**
 * Raised when attempting to create a resource with a unique identifier that already exists.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
