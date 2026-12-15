package com.expensetracker.repository;

import com.expensetracker.entity.Loan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for user-scoped {@link Loan} queries.
 */
public interface LoanRepository extends JpaRepository<Loan, Long> {

    List<Loan> findByUserIdOrderByStatusAscNextDueDateAscIdDesc(Long userId);

    Optional<Loan> findByIdAndUserId(Long id, Long userId);
}
