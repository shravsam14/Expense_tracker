package com.expensetracker.exception;

/**
 * Raised when a sensitive public endpoint exceeds allowed request rate limits.
 */
public class TooManyRequestsException extends RuntimeException {

    public TooManyRequestsException(String message) {
        super(message);
    }
}
