package com.expensetracker.service;

import com.expensetracker.dto.ExpenseListResponse;
import com.expensetracker.dto.ExpenseRequest;
import com.expensetracker.dto.ExpenseResponse;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExpenseServiceTest {

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private UserRepository userRepository;

    private ExpenseService expenseService;
    private User user;

    @BeforeEach
    void setUp() {
        LedgerSupport ledgerSupport = new LedgerSupport(userRepository);
        expenseService = new ExpenseService(expenseRepository, ledgerSupport);
        user = User.builder()
                .id(10L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .password("hashed")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void createBindsAuthenticatedUserAndNormalizesFields() {
        ExpenseRequest request = new ExpenseRequest();
        request.setAmount(new BigDecimal("450.50"));
        request.setCategory("food");
        request.setDescription("  Lunch with team  ");
        request.setTransactionDate(LocalDate.of(2026, 12, 4));
        request.setPaymentMethod("upi");
        request.setPersonName("  Cafe Verde  ");

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(expenseRepository.save(any(Expense.class))).thenAnswer(inv -> {
            Expense e = inv.getArgument(0);
            e.setId(99L);
            e.setCreatedAt(Instant.now());
            e.setUpdatedAt(Instant.now());
            return e;
        });

        ExpenseResponse response = expenseService.create("alex@example.com", request);

        ArgumentCaptor<Expense> captor = ArgumentCaptor.forClass(Expense.class);
        verify(expenseRepository).save(captor.capture());
        Expense saved = captor.getValue();

        assertThat(saved.getUser().getId()).isEqualTo(10L);
        assertThat(saved.getCategory()).isEqualTo("Food");
        assertThat(saved.getPaymentMethod()).isEqualTo("UPI");
        assertThat(saved.getDescription()).isEqualTo("Lunch with team");
        assertThat(saved.getPersonName()).isEqualTo("Cafe Verde");
        assertThat(response.getId()).isEqualTo(99L);
    }

    @Test
    void createRejectsUnsupportedCategoryAndPaymentMethod() {
        ExpenseRequest request = new ExpenseRequest();
        request.setAmount(new BigDecimal("100.00"));
        request.setCategory("Crypto");
        request.setDescription("Invalid test");
        request.setTransactionDate(LocalDate.of(2026, 12, 4));
        request.setPaymentMethod("Bitcoin");

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> expenseService.create("alex@example.com", request))
                .isInstanceOf(InvalidInputException.class)
                .satisfies(ex -> {
                    InvalidInputException iie = (InvalidInputException) ex;
                    assertThat(iie.getFieldErrors()).containsKeys("category", "paymentMethod");
                });
    }

    @Test
    void listComputesFilteredAndOverallTotals() {
        Expense e1 = Expense.builder()
                .id(1L).user(user).amount(new BigDecimal("200.00"))
                .category("Food").description("Dinner").transactionDate(LocalDate.of(2026, 12, 4))
                .paymentMethod("UPI").build();
        Expense e2 = Expense.builder()
                .id(2L).user(user).amount(new BigDecimal("150.25"))
                .category("Food").description("Coffee").transactionDate(LocalDate.of(2026, 12, 3))
                .paymentMethod("Cash").build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(expenseRepository.findAll(any(Specification.class), any(Sort.class))).thenReturn(List.of(e1, e2));
        when(expenseRepository.sumAmountByUserId(10L)).thenReturn(new BigDecimal("950.25"));

        ExpenseListResponse response = expenseService.list(
                "alex@example.com", "Food", null, null, null, null, "date", "desc");

        assertThat(response.getTotalCount()).isEqualTo(2);
        assertThat(response.getFilteredTotal()).isEqualByComparingTo("350.25");
        assertThat(response.getOverallTotal()).isEqualByComparingTo("950.25");
    }

    @Test
    void getByIdEnforcesUserOwnership() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(expenseRepository.findByIdAndUserId(eq(55L), eq(10L))).thenReturn(Optional.empty());

        assertThatThrownBy(() -> expenseService.getById("alex@example.com", 55L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateAndDeleteModifyUserOwnedExpense() {
        Expense existing = Expense.builder()
                .id(12L).user(user).amount(new BigDecimal("80.00"))
                .category("Transport").description("Metro").transactionDate(LocalDate.of(2026, 12, 1))
                .paymentMethod("UPI").build();

        ExpenseRequest updateReq = new ExpenseRequest();
        updateReq.setAmount(new BigDecimal("95.00"));
        updateReq.setCategory("Travel");
        updateReq.setDescription("Train ticket");
        updateReq.setTransactionDate(LocalDate.of(2026, 12, 2));
        updateReq.setPaymentMethod("Debit Card");

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(expenseRepository.findByIdAndUserId(12L, 10L)).thenReturn(Optional.of(existing));
        when(expenseRepository.save(any(Expense.class))).thenAnswer(inv -> inv.getArgument(0));

        ExpenseResponse updated = expenseService.update("alex@example.com", 12L, updateReq);
        assertThat(updated.getAmount()).isEqualByComparingTo("95.00");
        assertThat(updated.getCategory()).isEqualTo("Travel");
        assertThat(updated.getPaymentMethod()).isEqualTo("Debit Card");

        expenseService.delete("alex@example.com", 12L);
        verify(expenseRepository).delete(existing);
    }
}
