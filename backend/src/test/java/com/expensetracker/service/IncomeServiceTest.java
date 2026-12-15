package com.expensetracker.service;

import com.expensetracker.dto.IncomeListResponse;
import com.expensetracker.dto.IncomeRequest;
import com.expensetracker.dto.IncomeResponse;
import com.expensetracker.entity.Income;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.IncomeRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
class IncomeServiceTest {

    @Mock
    private IncomeRepository incomeRepository;

    @Mock
    private UserRepository userRepository;

    private IncomeService incomeService;
    private User user;

    @BeforeEach
    void setUp() {
        LedgerSupport ledgerSupport = new LedgerSupport(userRepository);
        incomeService = new IncomeService(incomeRepository, ledgerSupport);
        user = User.builder()
                .id(20L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .password("hashed")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void createNormalizesCategoryAndSavesForAuthenticatedUser() {
        IncomeRequest request = new IncomeRequest();
        request.setAmount(new BigDecimal("15000.00"));
        request.setCategory("freelancing");
        request.setDescription("Web UI Sprint");
        request.setIncomeDate(LocalDate.of(2026, 12, 4));
        request.setSourceName("Studio North");

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(incomeRepository.save(any(Income.class))).thenAnswer(inv -> {
            Income i = inv.getArgument(0);
            i.setId(44L);
            return i;
        });

        IncomeResponse response = incomeService.create("alex@example.com", request);

        assertThat(response.getId()).isEqualTo(44L);
        assertThat(response.getCategory()).isEqualTo("Freelancing");
        assertThat(response.getSourceName()).isEqualTo("Studio North");
    }

    @Test
    void listRejectsInvalidDateRangeAndComputesMonthlyTotal() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> incomeService.list(
                "alex@example.com", null, LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 1),
                null, "date", "desc"))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("Start date cannot be after end date");

        Income inc = Income.builder()
                .id(1L).user(user).amount(new BigDecimal("50000.00"))
                .category("Salary").description("December salary")
                .incomeDate(LocalDate.now()).sourceName("TechCorp").build();

        when(incomeRepository.findAll(any(Specification.class), any(Sort.class))).thenReturn(List.of(inc));
        when(incomeRepository.sumAmountByUserId(20L)).thenReturn(new BigDecimal("120000.00"));
        when(incomeRepository.sumAmountByUserIdAndDateBetween(eq(20L), any(LocalDate.class), any(LocalDate.class)))
                .thenReturn(new BigDecimal("50000.00"));

        IncomeListResponse list = incomeService.list(
                "alex@example.com", "Salary", null, null, null, "date", "desc");

        assertThat(list.getTotalCount()).isEqualTo(1);
        assertThat(list.getFilteredTotal()).isEqualByComparingTo("50000.00");
        assertThat(list.getOverallTotal()).isEqualByComparingTo("120000.00");
        assertThat(list.getCurrentMonthTotal()).isEqualByComparingTo("50000.00");
    }

    @Test
    void deleteThrowsNotFoundWhenRecordBelongsToAnotherUser() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(incomeRepository.findByIdAndUserId(77L, 20L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> incomeService.delete("alex@example.com", 77L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateAndDeleteWorkForOwner() {
        Income existing = Income.builder()
                .id(5L).user(user).amount(new BigDecimal("2500.00"))
                .category("Gifts").description("Birthday gift")
                .incomeDate(LocalDate.of(2026, 11, 20)).build();

        IncomeRequest req = new IncomeRequest();
        req.setAmount(new BigDecimal("3000.00"));
        req.setCategory("Part-time Job");
        req.setDescription("Tutoring");
        req.setIncomeDate(LocalDate.of(2026, 12, 1));

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(incomeRepository.findByIdAndUserId(5L, 20L)).thenReturn(Optional.of(existing));
        when(incomeRepository.save(any(Income.class))).thenAnswer(inv -> inv.getArgument(0));

        IncomeResponse updated = incomeService.update("alex@example.com", 5L, req);
        assertThat(updated.getCategory()).isEqualTo("Part-time Job");
        assertThat(updated.getAmount()).isEqualByComparingTo("3000.00");

        incomeService.delete("alex@example.com", 5L);
        verify(incomeRepository).delete(existing);
    }
}
