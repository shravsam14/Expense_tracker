package com.expensetracker.service;

import com.expensetracker.dto.SavingsGoalRequest;
import com.expensetracker.dto.SavingsGoalResponse;
import com.expensetracker.dto.SavingsTransactionRequest;
import com.expensetracker.dto.SavingsTransactionResponse;
import com.expensetracker.entity.SavingsGoal;
import com.expensetracker.entity.SavingsTransaction;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.SavingsGoalRepository;
import com.expensetracker.repository.SavingsTransactionRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SavingsServiceTest {

    @Mock
    private SavingsGoalRepository goalRepository;

    @Mock
    private SavingsTransactionRepository txRepository;

    @Mock
    private UserRepository userRepository;

    private SavingsService savingsService;
    private User user;

    @BeforeEach
    void setUp() {
        savingsService = new SavingsService(goalRepository, txRepository, new LedgerSupport(userRepository));
        user = User.builder()
                .id(15L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .password("hashed")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void contributionCompletesGoalAndWithdrawalReopensIt() {
        SavingsGoal goal = SavingsGoal.builder()
                .id(1L).user(user).goalName("Emergency Fund")
                .targetAmount(new BigDecimal("1000.00"))
                .currentAmount(new BigDecimal("400.00"))
                .targetDate(LocalDate.of(2027, 3, 1))
                .status("ACTIVE").build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(goalRepository.findByIdAndUserId(1L, 15L)).thenReturn(Optional.of(goal));
        when(goalRepository.save(any(SavingsGoal.class))).thenAnswer(inv -> inv.getArgument(0));
        when(txRepository.save(any(SavingsTransaction.class))).thenAnswer(inv -> {
            SavingsTransaction tx = inv.getArgument(0);
            tx.setId(50L);
            return tx;
        });

        SavingsTransactionRequest contrib = new SavingsTransactionRequest();
        contrib.setAmount(new BigDecimal("600.00"));
        contrib.setTransactionType("CONTRIBUTION");
        contrib.setTransactionDate(LocalDate.of(2026, 12, 4));
        contrib.setDescription("Bonus deposit");

        SavingsTransactionResponse txResp = savingsService.recordTransaction("alex@example.com", 1L, contrib);
        assertThat(txResp.getId()).isEqualTo(50L);
        assertThat(goal.getCurrentAmount()).isEqualByComparingTo("1000.00");
        assertThat(goal.getStatus()).isEqualTo("COMPLETED");

        SavingsTransactionRequest withdraw = new SavingsTransactionRequest();
        withdraw.setAmount(new BigDecimal("200.00"));
        withdraw.setTransactionType("WITHDRAWAL");
        withdraw.setTransactionDate(LocalDate.of(2026, 12, 5));

        savingsService.recordTransaction("alex@example.com", 1L, withdraw);
        assertThat(goal.getCurrentAmount()).isEqualByComparingTo("800.00");
        assertThat(goal.getStatus()).isEqualTo("ACTIVE");
    }

    @Test
    void withdrawalExceedingBalanceIsRejected() {
        SavingsGoal goal = SavingsGoal.builder()
                .id(1L).user(user).goalName("Laptop")
                .targetAmount(new BigDecimal("2000.00"))
                .currentAmount(new BigDecimal("300.00"))
                .targetDate(LocalDate.of(2027, 1, 1))
                .status("ACTIVE").build();

        SavingsTransactionRequest withdraw = new SavingsTransactionRequest();
        withdraw.setAmount(new BigDecimal("350.00"));
        withdraw.setTransactionType("WITHDRAWAL");
        withdraw.setTransactionDate(LocalDate.of(2026, 12, 4));

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(goalRepository.findByIdAndUserId(1L, 15L)).thenReturn(Optional.of(goal));

        assertThatThrownBy(() -> savingsService.recordTransaction("alex@example.com", 1L, withdraw))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("cannot exceed available saved balance");
    }

    @Test
    void createGoalAndFetchTransactionsWorkAndEnforceOwnership() {
        SavingsGoalRequest req = new SavingsGoalRequest();
        req.setGoalName("Travel Reserve");
        req.setTargetAmount(new BigDecimal("5000.00"));
        req.setTargetDate(LocalDate.of(2027, 6, 1));

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(goalRepository.save(any(SavingsGoal.class))).thenAnswer(inv -> {
            SavingsGoal g = inv.getArgument(0);
            g.setId(8L);
            return g;
        });

        SavingsGoalResponse created = savingsService.createGoal("alex@example.com", req);
        assertThat(created.getRemainingAmount()).isEqualByComparingTo("5000.00");
        assertThat(created.getProgressPercentage()).isEqualByComparingTo("0.00");

        when(goalRepository.findByIdAndUserId(99L, 15L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> savingsService.getTransactions("alex@example.com", 99L))
                .isInstanceOf(ResourceNotFoundException.class);

        when(goalRepository.findByIdAndUserId(8L, 15L)).thenReturn(Optional.of(
                SavingsGoal.builder().id(8L).user(user).build()));
        when(txRepository.findByGoalIdAndUserIdOrderByTransactionDateDescIdDesc(8L, 15L))
                .thenReturn(List.of());
        assertThat(savingsService.getTransactions("alex@example.com", 8L)).isEmpty();
        verify(txRepository).findByGoalIdAndUserIdOrderByTransactionDateDescIdDesc(8L, 15L);
    }
}
