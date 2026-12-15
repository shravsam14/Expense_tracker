package com.expensetracker.repository;

import com.expensetracker.entity.PlannedTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PlannedTransactionRepository
        extends JpaRepository<PlannedTransaction, Long>, JpaSpecificationExecutor<PlannedTransaction> {

    Optional<PlannedTransaction> findByIdAndUserId(Long id, Long userId);

    List<PlannedTransaction> findByUserIdAndStatusAndPlannedDateBetween(
            Long userId, String status, LocalDate start, LocalDate end);
}
