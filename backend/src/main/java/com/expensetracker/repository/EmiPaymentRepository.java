package com.expensetracker.repository;

import com.expensetracker.entity.EmiPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

/**
 * Repository for user-scoped {@link EmiPayment} queries.
 */
public interface EmiPaymentRepository extends JpaRepository<EmiPayment, Long> {

    List<EmiPayment> findByLoanIdAndUserIdOrderByPaymentDateDescIdDesc(Long loanId, Long userId);

    @Query("SELECT COALESCE(SUM(p.amountPaid), 0) FROM EmiPayment p WHERE p.loan.id = :loanId AND p.user.id = :userId")
    BigDecimal sumAmountPaidByLoanIdAndUserId(@Param("loanId") Long loanId, @Param("userId") Long userId);

    long countByLoanIdAndUserId(Long loanId, Long userId);

    @Query("SELECT COALESCE(SUM(p.amountPaid), 0) FROM EmiPayment p WHERE p.user.id = :userId")
    BigDecimal sumTotalPaidByUserId(@Param("userId") Long userId);

    @Query("SELECT p.loan.id, COALESCE(SUM(p.amountPaid), 0), COUNT(p) " +
           "FROM EmiPayment p WHERE p.user.id = :userId GROUP BY p.loan.id")
    List<Object[]> summarizeByUserId(@Param("userId") Long userId);
}
