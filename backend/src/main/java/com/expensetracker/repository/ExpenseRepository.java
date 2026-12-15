package com.expensetracker.repository;

import com.expensetracker.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for user-scoped {@link Expense} queries.
 */
public interface ExpenseRepository extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {

    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    List<Expense> findByUserIdOrderByTransactionDateDescIdDesc(Long userId);

    List<Expense> findTop10ByUserIdOrderByTransactionDateDescIdDesc(Long userId);

    List<Expense> findByUserIdAndTransactionDateBetween(Long userId, LocalDate startDate, LocalDate endDate);

    List<Expense> findByUserIdInAndSharedTrueOrderByTransactionDateDescIdDesc(Collection<Long> userIds);

    List<Expense> findByUserIdInAndSharedTrueAndTransactionDateBetween(
            Collection<Long> userIds, LocalDate startDate, LocalDate endDate);

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e WHERE e.user.id = :userId")
    BigDecimal sumAmountByUserId(@Param("userId") Long userId);
}
