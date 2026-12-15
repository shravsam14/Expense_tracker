package com.expensetracker.repository;

import com.expensetracker.entity.SavingsTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Repository for user-scoped {@link SavingsTransaction} history queries.
 */
public interface SavingsTransactionRepository extends JpaRepository<SavingsTransaction, Long> {

    List<SavingsTransaction> findByGoalIdAndUserIdOrderByTransactionDateDescIdDesc(Long goalId, Long userId);

    List<SavingsTransaction> findByUserIdOrderByTransactionDateAscIdAsc(Long userId);
}
