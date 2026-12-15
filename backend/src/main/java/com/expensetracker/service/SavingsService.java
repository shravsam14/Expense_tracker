package com.expensetracker.service;

import com.expensetracker.dto.SavingsGoalRequest;
import com.expensetracker.dto.SavingsGoalResponse;
import com.expensetracker.dto.SavingsListResponse;
import com.expensetracker.dto.SavingsTransactionRequest;
import com.expensetracker.dto.SavingsTransactionResponse;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.SavingsGoal;
import com.expensetracker.entity.SavingsTransaction;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.SavingsGoalRepository;
import com.expensetracker.repository.SavingsTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

/**
 * Manages user savings goals and atomic contribution/withdrawal transactions.
 */
@Service
@RequiredArgsConstructor
public class SavingsService {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");

    private final SavingsGoalRepository savingsGoalRepository;
    private final SavingsTransactionRepository savingsTransactionRepository;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public SavingsGoalResponse createGoal(String userEmail, SavingsGoalRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        String requestedStatus = resolveRequestedStatus(request.getStatus(), "ACTIVE");
        String initialStatus = "PAUSED".equals(requestedStatus) ? "PAUSED" : "ACTIVE";

        SavingsGoal goal = SavingsGoal.builder()
                .user(user)
                .goalName(request.getGoalName().trim())
                .targetAmount(request.getTargetAmount())
                .currentAmount(BigDecimal.ZERO)
                .targetDate(request.getTargetDate())
                .description(ledgerSupport.trimToNull(request.getDescription()))
                .status(initialStatus)
                .build();

        return toGoalResponse(savingsGoalRepository.save(goal));
    }

    @Transactional(readOnly = true)
    public SavingsListResponse listGoals(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        List<SavingsGoal> goals = savingsGoalRepository.findByUserIdOrderByTargetDateAscIdDesc(user.getId());
        List<SavingsGoalResponse> items = goals.stream().map(this::toGoalResponse).toList();

        BigDecimal totalActiveSaved = goals.stream()
                .filter(g -> "ACTIVE".equals(g.getStatus()))
                .map(SavingsGoal::getCurrentAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalTargetAmount = goals.stream()
                .map(SavingsGoal::getTargetAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long activeCount = goals.stream().filter(g -> "ACTIVE".equals(g.getStatus())).count();
        long completedCount = goals.stream().filter(g -> "COMPLETED".equals(g.getStatus())).count();
        long pausedCount = goals.stream().filter(g -> "PAUSED".equals(g.getStatus())).count();

        return SavingsListResponse.builder()
                .items(items)
                .totalCount(items.size())
                .totalActiveSaved(totalActiveSaved)
                .totalTargetAmount(totalTargetAmount)
                .activeCount(activeCount)
                .completedCount(completedCount)
                .pausedCount(pausedCount)
                .build();
    }

    @Transactional(readOnly = true)
    public SavingsGoalResponse getGoalById(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        SavingsGoal goal = savingsGoalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));
        return toGoalResponse(goal);
    }

    @Transactional
    public SavingsGoalResponse updateGoal(String userEmail, Long id, SavingsGoalRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        SavingsGoal goal = savingsGoalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));

        goal.setGoalName(request.getGoalName().trim());
        goal.setTargetAmount(request.getTargetAmount());
        goal.setTargetDate(request.getTargetDate());
        goal.setDescription(ledgerSupport.trimToNull(request.getDescription()));

        String requestedStatus = resolveRequestedStatus(request.getStatus(), goal.getStatus());
        if (goal.getCurrentAmount().compareTo(goal.getTargetAmount()) >= 0) {
            goal.setStatus("PAUSED".equals(requestedStatus) ? "PAUSED" : "COMPLETED");
        } else if ("PAUSED".equals(requestedStatus)) {
            goal.setStatus("PAUSED");
        } else {
            goal.setStatus("ACTIVE");
        }

        return toGoalResponse(savingsGoalRepository.save(goal));
    }

    @Transactional
    public void deleteGoal(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        SavingsGoal goal = savingsGoalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));
        savingsGoalRepository.delete(goal);
    }

    @Transactional
    public SavingsTransactionResponse recordTransaction(
            String userEmail, Long goalId, SavingsTransactionRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        SavingsGoal goal = savingsGoalRepository.findByIdAndUserId(goalId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));

        String type = LedgerConstants.normalizeAllowedValue(
                        request.getTransactionType(), LedgerConstants.SAVINGS_TRANSACTION_TYPES)
                .orElseThrow(() -> new InvalidInputException(
                        "Validation failed for savings transaction.",
                        Map.of("transactionType", "Transaction type must be CONTRIBUTION or WITHDRAWAL.")));

        BigDecimal amount = request.getAmount();
        BigDecimal currentBalance = goal.getCurrentAmount();
        BigDecimal updatedBalance;

        if ("WITHDRAWAL".equals(type)) {
            if (amount.compareTo(currentBalance) > 0) {
                throw new InvalidInputException(
                        "Withdrawal amount cannot exceed available saved balance.",
                        Map.of("amount", "Insufficient saved balance for this withdrawal."));
            }
            updatedBalance = currentBalance.subtract(amount);
        } else {
            updatedBalance = currentBalance.add(amount);
        }

        goal.setCurrentAmount(updatedBalance);
        if (updatedBalance.compareTo(goal.getTargetAmount()) >= 0) {
            goal.setStatus("COMPLETED");
        } else if ("COMPLETED".equals(goal.getStatus())) {
            goal.setStatus("ACTIVE");
        }

        SavingsTransaction tx = SavingsTransaction.builder()
                .goal(goal)
                .user(user)
                .amount(amount)
                .transactionType(type)
                .transactionDate(request.getTransactionDate())
                .description(ledgerSupport.trimToNull(request.getDescription()))
                .build();

        savingsGoalRepository.save(goal);
        SavingsTransaction savedTx = savingsTransactionRepository.save(tx);
        return toTransactionResponse(savedTx);
    }

    @Transactional(readOnly = true)
    public List<SavingsTransactionResponse> getTransactions(String userEmail, Long goalId) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        savingsGoalRepository.findByIdAndUserId(goalId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));

        return savingsTransactionRepository
                .findByGoalIdAndUserIdOrderByTransactionDateDescIdDesc(goalId, user.getId())
                .stream()
                .map(this::toTransactionResponse)
                .toList();
    }

    private String resolveRequestedStatus(String rawStatus, String fallback) {
        String trimmed = ledgerSupport.trimToNull(rawStatus);
        if (trimmed == null) {
            return fallback;
        }
        return LedgerConstants.normalizeAllowedValue(trimmed, LedgerConstants.SAVINGS_STATUSES)
                .orElseThrow(() -> new InvalidInputException(
                        "Validation failed for savings goal.",
                        Map.of("status", "Status must be ACTIVE, COMPLETED, or PAUSED.")));
    }

    private SavingsGoalResponse toGoalResponse(SavingsGoal goal) {
        BigDecimal target = goal.getTargetAmount();
        BigDecimal current = goal.getCurrentAmount();
        BigDecimal diff = target.subtract(current);
        BigDecimal remaining = diff.compareTo(BigDecimal.ZERO) > 0 ? diff : BigDecimal.ZERO;

        BigDecimal progress = BigDecimal.ZERO;
        if (target.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal rawPct = current.multiply(ONE_HUNDRED).divide(target, 2, RoundingMode.HALF_UP);
            progress = rawPct.compareTo(ONE_HUNDRED) > 0 ? ONE_HUNDRED : rawPct;
        }

        return SavingsGoalResponse.builder()
                .id(goal.getId())
                .goalName(goal.getGoalName())
                .targetAmount(target)
                .currentAmount(current)
                .remainingAmount(remaining)
                .progressPercentage(progress)
                .targetDate(goal.getTargetDate())
                .description(goal.getDescription())
                .status(goal.getStatus())
                .createdAt(goal.getCreatedAt())
                .updatedAt(goal.getUpdatedAt())
                .build();
    }

    private SavingsTransactionResponse toTransactionResponse(SavingsTransaction tx) {
        return SavingsTransactionResponse.builder()
                .id(tx.getId())
                .goalId(tx.getGoal().getId())
                .amount(tx.getAmount())
                .transactionType(tx.getTransactionType())
                .transactionDate(tx.getTransactionDate())
                .description(tx.getDescription())
                .createdAt(tx.getCreatedAt())
                .build();
    }
}
