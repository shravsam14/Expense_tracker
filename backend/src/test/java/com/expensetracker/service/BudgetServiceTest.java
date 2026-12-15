package com.expensetracker.service;

import com.expensetracker.dto.BudgetListResponse;
import com.expensetracker.dto.BudgetRequest;
import com.expensetracker.dto.BudgetResponse;
import com.expensetracker.entity.Budget;
import com.expensetracker.entity.Expense;
import com.expensetracker.entity.User;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BudgetServiceTest {

    @Mock
    private BudgetRepository budgetRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private UserRepository userRepository;

    private BudgetService budgetService;
    private User user;

    @BeforeEach
    void setUp() {
        budgetService = new BudgetService(budgetRepository, expenseRepository, new LedgerSupport(userRepository));
        user = User.builder()
                .id(10L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .password("hashed")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void createWeeklyBudgetAutoComputesSevenDayWindowAndCalculatesSpend() {
        BudgetRequest request = new BudgetRequest();
        request.setName("Weekly Food Cap");
        request.setAmountLimit(new BigDecimal("1000.00"));
        request.setPeriod("weekly");
        request.setCategory("food");
        request.setStartDate(LocalDate.of(2026, 12, 1));

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(budgetRepository.save(any(Budget.class))).thenAnswer(inv -> {
            Budget b = inv.getArgument(0);
            b.setId(5L);
            return b;
        });
        when(expenseRepository.findByUserIdAndTransactionDateBetween(
                10L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 7)))
                .thenReturn(List.of(
                        Expense.builder().id(1L).amount(new BigDecimal("850.00")).category("Food")
                                .transactionDate(LocalDate.of(2026, 12, 3)).build(),
                        Expense.builder().id(2L).amount(new BigDecimal("500.00")).category("Travel")
                                .transactionDate(LocalDate.of(2026, 12, 4)).build()
                ));

        BudgetResponse response = budgetService.create("alex@example.com", request);

        ArgumentCaptor<Budget> captor = ArgumentCaptor.forClass(Budget.class);
        verify(budgetRepository).save(captor.capture());
        assertThat(captor.getValue().getEndDate()).isEqualTo(LocalDate.of(2026, 12, 7));
        assertThat(response.getPeriod()).isEqualTo("WEEKLY");
        assertThat(response.getCategory()).isEqualTo("Food");
        assertThat(response.getSpentAmount()).isEqualByComparingTo("850.00");
        assertThat(response.getRemainingAmount()).isEqualByComparingTo("150.00");
        assertThat(response.getPercentageUsed()).isEqualByComparingTo("85.00");
        assertThat(response.getAlertStatus()).isEqualTo("APPROACHING");
    }

    @Test
    void listDeduplicatesOverlappingOverallAndCategoryBudgetsAndDetectsExceeded() {
        Budget overall = Budget.builder()
                .id(1L).user(user).name("Monthly Overall").amountLimit(new BigDecimal("5000.00"))
                .period("MONTHLY").category(null)
                .startDate(LocalDate.of(2026, 12, 1)).endDate(LocalDate.of(2026, 12, 31)).build();
        Budget food = Budget.builder()
                .id(2L).user(user).name("Monthly Food").amountLimit(new BigDecimal("1000.00"))
                .period("MONTHLY").category("Food")
                .startDate(LocalDate.of(2026, 12, 1)).endDate(LocalDate.of(2026, 12, 31)).build();

        Expense foodExp = Expense.builder().id(101L).amount(new BigDecimal("1200.00"))
                .category("Food").transactionDate(LocalDate.of(2026, 12, 5)).build();
        Expense rentExp = Expense.builder().id(102L).amount(new BigDecimal("3000.00"))
                .category("Rent").transactionDate(LocalDate.of(2026, 12, 2)).build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(budgetRepository.findByUserIdOrderByStartDateDescIdDesc(10L)).thenReturn(List.of(overall, food));
        when(expenseRepository.findByUserIdAndTransactionDateBetween(
                10L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(List.of(foodExp, rentExp));

        BudgetListResponse list = budgetService.list("alex@example.com", null);

        // Deduplicated spend: 1200 + 3000 = 4200 (Food is NOT double-counted)
        assertThat(list.getDeduplicatedSpent()).isEqualByComparingTo("4200.00");
        assertThat(list.getOverallBudgetLimit()).isEqualByComparingTo("5000.00");
        assertThat(list.getCategoryBudgetLimit()).isEqualByComparingTo("1000.00");
        assertThat(list.getApproachingCount()).isEqualTo(1L); // Overall 4200/5000 = 84%
        assertThat(list.getExceededCount()).isEqualTo(1L);    // Food 1200/1000 = 120%
        assertThat(list.getItems().get(1).getOverBudgetAmount()).isEqualByComparingTo("200.00");
    }

    @Test
    void getByIdThrowsNotFoundForAnotherUsersBudget() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(budgetRepository.findByIdAndUserId(eq(77L), eq(10L))).thenReturn(Optional.empty());

        assertThatThrownBy(() -> budgetService.getById("alex@example.com", 77L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateAndDeleteBudgetWorkForOwner() {
        Budget existing = Budget.builder()
                .id(3L).user(user).name("Old Name").amountLimit(new BigDecimal("500.00"))
                .period("WEEKLY").category("Food")
                .startDate(LocalDate.of(2026, 12, 1)).endDate(LocalDate.of(2026, 12, 7)).build();

        BudgetRequest update = new BudgetRequest();
        update.setName("Updated Groceries");
        update.setAmountLimit(new BigDecimal("1500.00"));
        update.setPeriod("MONTHLY");
        update.setCategory("Groceries");
        update.setStartDate(LocalDate.of(2026, 12, 1));
        update.setEndDate(LocalDate.of(2026, 12, 31));

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(budgetRepository.findByIdAndUserId(3L, 10L)).thenReturn(Optional.of(existing));
        when(budgetRepository.save(any(Budget.class))).thenAnswer(inv -> inv.getArgument(0));
        when(expenseRepository.findByUserIdAndTransactionDateBetween(
                10L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(List.of());

        BudgetResponse updated = budgetService.update("alex@example.com", 3L, update);
        assertThat(updated.getName()).isEqualTo("Updated Groceries");
        assertThat(updated.getCategory()).isEqualTo("Groceries");

        budgetService.delete("alex@example.com", 3L);
        verify(budgetRepository).delete(existing);
    }
}
