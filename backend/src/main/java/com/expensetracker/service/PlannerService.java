package com.expensetracker.service;

import com.expensetracker.dto.PlannedTransactionRequest;
import com.expensetracker.dto.PlannedTransactionResponse;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.PlannedTransaction;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.PlannedTransactionRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Manages calendar-planned transactions without auto-creating actual ledger records.
 */
@Service
@RequiredArgsConstructor
public class PlannerService {

    private final PlannedTransactionRepository plannedRepository;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public PlannedTransactionResponse create(String userEmail, PlannedTransactionRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        ValidatedFields fields = validateAndNormalize(request);

        PlannedTransaction item = PlannedTransaction.builder()
                .user(user)
                .title(request.getTitle().trim())
                .amount(request.getAmount())
                .transactionType(fields.type())
                .category(request.getCategory().trim())
                .plannedDate(request.getPlannedDate())
                .description(ledgerSupport.trimToNull(request.getDescription()))
                .status(fields.status())
                .build();

        return toResponse(plannedRepository.save(item));
    }

    @Transactional(readOnly = true)
    public List<PlannedTransactionResponse> list(
            String userEmail,
            LocalDate startDate,
            LocalDate endDate,
            String type,
            String status) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        ledgerSupport.validateDateRange(startDate, endDate);

        String trimmedType = ledgerSupport.trimToNull(type);
        String normalizedType = trimmedType == null ? null :
                LedgerConstants.normalizeAllowedValue(trimmedType, LedgerConstants.PLANNED_TYPES)
                        .orElseThrow(() -> new InvalidInputException("Invalid planner transaction type filter."));

        String trimmedStatus = ledgerSupport.trimToNull(status);
        String normalizedStatus = trimmedStatus == null ? null :
                LedgerConstants.normalizeAllowedValue(trimmedStatus, LedgerConstants.PLANNED_STATUSES)
                        .orElseThrow(() -> new InvalidInputException("Invalid planner status filter."));

        Specification<PlannedTransaction> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), user.getId()));

            if (normalizedType != null) {
                predicates.add(cb.equal(root.get("transactionType"), normalizedType));
            }
            if (normalizedStatus != null) {
                predicates.add(cb.equal(root.get("status"), normalizedStatus));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("plannedDate"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("plannedDate"), endDate));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Sort sort = Sort.by(Sort.Direction.ASC, "plannedDate").and(Sort.by(Sort.Direction.ASC, "id"));
        return plannedRepository.findAll(spec, sort).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PlannedTransactionResponse getById(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        PlannedTransaction item = plannedRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Planned item not found."));
        return toResponse(item);
    }

    @Transactional
    public PlannedTransactionResponse update(String userEmail, Long id, PlannedTransactionRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        PlannedTransaction item = plannedRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Planned item not found."));

        ValidatedFields fields = validateAndNormalize(request);
        item.setTitle(request.getTitle().trim());
        item.setAmount(request.getAmount());
        item.setTransactionType(fields.type());
        item.setCategory(request.getCategory().trim());
        item.setPlannedDate(request.getPlannedDate());
        item.setDescription(ledgerSupport.trimToNull(request.getDescription()));
        item.setStatus(fields.status());

        return toResponse(plannedRepository.save(item));
    }

    @Transactional
    public PlannedTransactionResponse updateStatus(String userEmail, Long id, String rawStatus) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        PlannedTransaction item = plannedRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Planned item not found."));

        String targetStatus = ledgerSupport.trimToNull(rawStatus);
        String resolvedStatus = targetStatus == null
                ? "COMPLETED"
                : LedgerConstants.normalizeAllowedValue(targetStatus, LedgerConstants.PLANNED_STATUSES)
                        .orElseThrow(() -> new InvalidInputException(
                                "Invalid status.", Map.of("status", "Status must be PLANNED, COMPLETED, or CANCELLED.")));

        item.setStatus(resolvedStatus);
        return toResponse(plannedRepository.save(item));
    }

    @Transactional
    public void delete(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        PlannedTransaction item = plannedRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Planned item not found."));
        plannedRepository.delete(item);
    }

    private ValidatedFields validateAndNormalize(PlannedTransactionRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();

        String type = LedgerConstants.normalizeAllowedValue(
                        request.getTransactionType(), LedgerConstants.PLANNED_TYPES)
                .orElse(null);
        if (type == null) {
            errors.put("transactionType", "Type must be EXPENSE, INCOME, SAVINGS, BILL, or EMI.");
        }

        String rawStatus = ledgerSupport.trimToNull(request.getStatus());
        String status = rawStatus == null ? "PLANNED" :
                LedgerConstants.normalizeAllowedValue(rawStatus, LedgerConstants.PLANNED_STATUSES).orElse(null);
        if (status == null) {
            errors.put("status", "Status must be PLANNED, COMPLETED, or CANCELLED.");
        }

        if (!errors.isEmpty()) {
            throw new InvalidInputException("Validation failed for planned transaction.", errors);
        }

        return new ValidatedFields(type, status);
    }

    private PlannedTransactionResponse toResponse(PlannedTransaction item) {
        return PlannedTransactionResponse.builder()
                .id(item.getId())
                .title(item.getTitle())
                .amount(item.getAmount())
                .transactionType(item.getTransactionType())
                .category(item.getCategory())
                .plannedDate(item.getPlannedDate())
                .description(item.getDescription())
                .status(item.getStatus())
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .build();
    }

    private record ValidatedFields(String type, String status) {
    }
}
