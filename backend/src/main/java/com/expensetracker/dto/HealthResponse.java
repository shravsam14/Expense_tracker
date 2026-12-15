package com.expensetracker.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

/**
 * Response payload for the {@code GET /api/health} endpoint.
 */
@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class HealthResponse {

    private final String status;
    private final String application;
    private final Instant timestamp;
    private final DatabaseStatus database;
    private final MigrationStatus migrations;

    @Getter
    @Builder
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class DatabaseStatus {
        private final String status;
        private final String product;
        private final String version;
        private final String schema;
        private final String error;
    }

    @Getter
    @Builder
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class MigrationStatus {
        private final String status;
        private final int appliedCount;
        private final String currentVersion;
    }
}
