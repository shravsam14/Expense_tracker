package com.expensetracker.service;

import com.expensetracker.dto.EmiPaymentRequest;
import com.expensetracker.dto.EmiPaymentResponse;
import com.expensetracker.dto.LoanRequest;
import com.expensetracker.dto.LoanResponse;
import com.expensetracker.entity.EmiPayment;
import com.expensetracker.entity.Loan;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.EmiPaymentRepository;
import com.expensetracker.repository.LoanRepository;
import com.expensetracker.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoanServiceTest {

    @Mock
    private LoanRepository loanRepository;

    @Mock
    private EmiPaymentRepository paymentRepository;

    @Mock
    private UserRepository userRepository;

    private LoanService loanService;
    private User user;

    @BeforeEach
    void setUp() {
        loanService = new LoanService(loanRepository, paymentRepository, new LedgerSupport(userRepository));
        user = User.builder()
                .id(30L)
                .fullName("Alex Morgan")
                .email("alex@example.com")
                .password("hashed")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void createLoanDefaultsOutstandingAndNextDueDate() {
        LoanRequest req = new LoanRequest();
        req.setLoanName("Education Loan");
        req.setPrincipalAmount(new BigDecimal("120000.00"));
        req.setInterestRate(new BigDecimal("8.50"));
        req.setDurationMonths(24);
        req.setMonthlyEmi(new BigDecimal("5500.00"));
        req.setStartDate(LocalDate.of(2026, 12, 1));

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(loanRepository.save(any(Loan.class))).thenAnswer(inv -> {
            Loan l = inv.getArgument(0);
            l.setId(4L);
            return l;
        });

        LoanResponse created = loanService.create("alex@example.com", req);
        assertThat(created.getOutstandingAmount()).isEqualByComparingTo("120000.00");
        assertThat(created.getNextDueDate()).isEqualTo(LocalDate.of(2027, 1, 1));
        assertThat(created.getRemainingInstallments()).isEqualTo(22);
        assertThat(created.getStatus()).isEqualTo("ACTIVE");
    }

    @Test
    void confirmedEmiPaymentReducesOutstandingAdvancesDueDateAndClosesWhenPaidOff() {
        Loan loan = Loan.builder()
                .id(4L).user(user).loanName("Bike Loan")
                .principalAmount(new BigDecimal("20000.00"))
                .outstandingAmount(new BigDecimal("10000.00"))
                .interestRate(new BigDecimal("9.00"))
                .durationMonths(4)
                .monthlyEmi(new BigDecimal("5000.00"))
                .startDate(LocalDate.of(2026, 10, 1))
                .nextDueDate(LocalDate.of(2026, 12, 1))
                .status("ACTIVE")
                .build();

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(loanRepository.findByIdAndUserId(4L, 30L)).thenReturn(Optional.of(loan));
        when(loanRepository.save(any(Loan.class))).thenAnswer(inv -> inv.getArgument(0));
        when(paymentRepository.save(any(EmiPayment.class))).thenAnswer(inv -> {
            EmiPayment p = inv.getArgument(0);
            p.setId(100L);
            return p;
        });

        EmiPaymentRequest first = new EmiPaymentRequest();
        first.setAmountPaid(new BigDecimal("5000.00"));
        first.setPaymentDate(LocalDate.of(2026, 12, 1));
        first.setNotes("Dec EMI");

        EmiPaymentResponse p1 = loanService.recordPayment("alex@example.com", 4L, first);
        assertThat(p1.getPaymentStatus()).isEqualTo("PAID");
        assertThat(loan.getOutstandingAmount()).isEqualByComparingTo("5000.00");
        assertThat(loan.getNextDueDate()).isEqualTo(LocalDate.of(2027, 1, 1));
        assertThat(loan.getStatus()).isEqualTo("ACTIVE");

        EmiPaymentRequest second = new EmiPaymentRequest();
        second.setAmountPaid(new BigDecimal("5000.00"));
        second.setPaymentDate(LocalDate.of(2027, 1, 1));

        loanService.recordPayment("alex@example.com", 4L, second);
        assertThat(loan.getOutstandingAmount()).isEqualByComparingTo("0.00");
        assertThat(loan.getStatus()).isEqualTo("CLOSED");
        assertThat(loan.getNextDueDate()).isNull();

        assertThatThrownBy(() -> loanService.recordPayment("alex@example.com", 4L, second))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("already closed");
    }

    @Test
    void getPaymentsEnforcesOwnership() {
        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(loanRepository.findByIdAndUserId(999L, 30L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> loanService.getPayments("alex@example.com", 999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
