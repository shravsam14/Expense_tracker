package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

/**
 * Generic message response payload.
 */
@Getter
@Builder
public class MessageResponse {

    private final String message;
}
