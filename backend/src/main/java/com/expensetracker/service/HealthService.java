package com.expensetracker.service;

import com.expensetracker.dto.HealthResponse;
import com.expensetracker.dto.HealthResponse.DatabaseStatus;
import com.expensetracker.dto.HealthResponse.MigrationStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;

/**
 * Checks application, MySQL database connectivity, and Flyway migration status.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class HealthService {

    private final DataSource dataSource;
    private final ObjectProvider<Flyway> flywayProvider;

    @Value("${spring.application.name:expense-tracker-backend}")
    private String applicationName;

    public HealthResponse checkHealth() {
        DatabaseStatus dbStatus = verifyDatabase();
        MigrationStatus migrationStatus = "UP".equals(dbStatus.getStatus()) ? checkMigrations() : null;
        String overallStatus = "UP".equals(dbStatus.getStatus()) ? "UP" : "DOWN";

        return HealthResponse.builder()
                .status(overallStatus)
                .application(applicationName)
                .timestamp(Instant.now())
                .database(dbStatus)
                .migrations(migrationStatus)
                .build();
    }

    private DatabaseStatus verifyDatabase() {
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement("SELECT 1");
             ResultSet resultSet = statement.executeQuery()) {

            if (!resultSet.next() || resultSet.getInt(1) != 1) {
                return DatabaseStatus.builder()
                        .status("DOWN")
                        .error("Database validation query returned unexpected result")
                        .build();
            }

            DatabaseMetaData metaData = connection.getMetaData();
            return DatabaseStatus.builder()
                    .status("UP")
                    .product(metaData.getDatabaseProductName())
                    .version(metaData.getDatabaseProductVersion())
                    .schema(connection.getCatalog())
                    .build();
        } catch (SQLException ex) {
            log.error("Database health check failed: {}", ex.getMessage());
            return DatabaseStatus.builder()
                    .status("DOWN")
                    .error("Unable to connect to MySQL database")
                    .build();
        }
    }

    private MigrationStatus checkMigrations() {
        Flyway flyway = flywayProvider.getIfAvailable();
        if (flyway == null) {
            return null;
        }
        try {
            MigrationInfo[] applied = flyway.info().applied();
            MigrationInfo current = flyway.info().current();
            return MigrationStatus.builder()
                    .status("UP")
                    .appliedCount(applied.length)
                    .currentVersion(current != null && current.getVersion() != null
                            ? current.getVersion().getVersion()
                            : "none")
                    .build();
        } catch (RuntimeException ex) {
            log.warn("Unable to query Flyway migration info: {}", ex.getMessage());
            return MigrationStatus.builder()
                    .status("UNKNOWN")
                    .appliedCount(0)
                    .build();
        }
    }
}
