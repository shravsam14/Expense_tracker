package com.expensetracker.repository;

import com.expensetracker.entity.Budget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for user-scoped {@link Budget} queries.
 */
public interface BudgetRepository extends JpaRepository<Budget, Long> {

    List<Budget> findByUserIdOrderByStartDateDescIdDesc(Long userId);

    List<Budget> findByUserIdAndPeriodOrderByStartDateDescIdDesc(Long userId, String period);

    List<Budget> findByUserIdInAndSharedTrueOrderByStartDateDescIdDesc(Collection<Long> userIds);

    Optional<Budget> findByIdAndUserId(Long id, Long userId);
}
