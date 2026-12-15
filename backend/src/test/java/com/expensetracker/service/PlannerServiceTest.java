package com.expensetracker.service;

import com.expensetracker.dto.PlannedTransactionRequest;
import com.expensetracker.dto.PlannedTransactionResponse;
import com.expensetracker.entity.PlannedTransaction;
import com.expensetracker.entity.User;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.PlannedTransactionRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PlannerServiceTest {

    @Mock
    private PlannedTransactionRepository plannedRepository;

    @Mock
    private UserRepository userRepository;

    private PlannerService plannerService;
    private User user;

    @BeforeEach
    void setUp() {
        plannerService = new PlannerService(plannedRepository, new LedgerSupport(userRepository));
        user = User.builder().id(1L).fullName("Alex").email("alex@example.com").password("x").build();
    }

    @Test
    void createAndCompletePlannedTransactionUpdatesOnlyStatus() {
        PlannedTransactionRequest req = new PlannedTransactionRequest();
        req.setTitle("Electricity Bill");
        req.setAmount(new BigDecimal("1850.00"));
        req.setTransactionType("bill");
        req.setCategory("Bills");
        req.setPlannedDate(LocalDate.of(2026, 12, 10));

        PlannedTransaction saved = PlannedTransaction.builder()
                .id(11L).user(user).title("Electricity Bill")
                .amount(new BigDecimal("1850.00")).transactionType("BILL")
                .category("Bills").plannedDate(LocalDate.of(2026, 12, 10))
                .status("PLANNED").build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(plannedRepository.save(any(PlannedTransaction.class))).thenReturn(saved);

        PlannedTransactionResponse created = plannerService.create("alex@example.com", req);
        assertThat(created.getTransactionType()).isEqualTo("BILL");
        assertThat(created.getStatus()).isEqualTo("PLANNED");

        when(plannedRepository.findByIdAndUserId(11L, 1L)).thenReturn(Optional.of(saved));
        PlannedTransactionResponse completed = plannerService.updateStatus("alex@example.com", 11L, "COMPLETED");
        assertThat(completed.getStatus()).isEqualTo("COMPLETED");
        verify(plannedRepository).findByIdAndUserId(11L, 1L);
    }

    @Test
    void accessingAnotherUsersPlannedItemThrowsNotFound() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(plannedRepository.findByIdAndUserId(88L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> plannerService.getById("alex@example.com", 88L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
