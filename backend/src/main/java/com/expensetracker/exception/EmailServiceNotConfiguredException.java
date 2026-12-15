package com.expensetracker.exception;

/**
 * Raised when password reset email delivery is invoked without SMTP credentials configured.
 */
public class EmailServiceNotConfiguredException extends RuntimeException {

    public EmailServiceNotConfiguredException(String message) {
        super(message);
    }
}
