package com.expensetracker.exception;

/**
 * Raised when the application cannot establish or verify a database connection.
 */
public class DatabaseConnectionException extends RuntimeException {

    public DatabaseConnectionException(String message, Throwable cause) {
        super(message, cause);
    }
}
