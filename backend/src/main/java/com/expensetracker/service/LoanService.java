package com.expensetracker.service;

import com.expensetracker.dto.EmiPaymentRequest;
import com.expensetracker.dto.EmiPaymentResponse;
import com.expensetracker.dto.LoanListResponse;
import com.expensetracker.dto.LoanRequest;
import com.expensetracker.dto.LoanResponse;
import com.expensetracker.entity.EmiPayment;
import com.expensetracker.entity.LedgerConstants;
import com.expensetracker.entity.Loan;
import com.expensetracker.entity.User;
import com.expensetracker.exception.InvalidInputException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.repository.EmiPaymentRepository;
import com.expensetracker.repository.LoanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Manages user loans and explicitly confirmed EMI payments.
 */
@Service
@RequiredArgsConstructor
public class LoanService {

    private final LoanRepository loanRepository;
    private final EmiPaymentRepository emiPaymentRepository;
    private final LedgerSupport ledgerSupport;

    @Transactional
    public LoanResponse create(String userEmail, LoanRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);

        BigDecimal outstanding = request.getOutstandingAmount() != null
                ? request.getOutstandingAmount()
                : request.getPrincipalAmount();

        String status = resolveStatus(request.getStatus(), outstanding);
        if ("CLOSED".equals(status)) {
            outstanding = BigDecimal.ZERO;
        }

        LocalDate nextDueDate = "CLOSED".equals(status)
                ? null
                : (request.getNextDueDate() != null
                        ? request.getNextDueDate()
                        : request.getStartDate().plusMonths(1));

        Loan loan = Loan.builder()
                .user(user)
                .loanName(request.getLoanName().trim())
                .principalAmount(request.getPrincipalAmount())
                .outstandingAmount(outstanding)
                .interestRate(request.getInterestRate())
                .durationMonths(request.getDurationMonths())
                .monthlyEmi(request.getMonthlyEmi())
                .startDate(request.getStartDate())
                .nextDueDate(nextDueDate)
                .status(status)
                .build();

        Loan saved = loanRepository.save(loan);
        return toLoanResponse(saved, BigDecimal.ZERO, 0L);
    }

    @Transactional(readOnly = true)
    public LoanListResponse list(String userEmail) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        List<Loan> loans = loanRepository.findByUserIdOrderByStatusAscNextDueDateAscIdDesc(user.getId());

        Map<Long, PaymentSummary> summaryMap = new HashMap<>();
        for (Object[] row : emiPaymentRepository.summarizeByUserId(user.getId())) {
            Long loanId = (Long) row[0];
            BigDecimal sum = (BigDecimal) row[1];
            Long count = ((Number) row[2]).longValue();
            summaryMap.put(loanId, new PaymentSummary(sum, count));
        }

        List<LoanResponse> items = loans.stream()
                .map(loan -> {
                    PaymentSummary s = summaryMap.getOrDefault(loan.getId(), PaymentSummary.EMPTY);
                    return toLoanResponse(loan, s.totalPaid(), s.count());
                })
                .toList();

        BigDecimal totalOutstanding = loans.stream()
                .filter(l -> "ACTIVE".equals(l.getStatus()))
                .map(Loan::getOutstandingAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalMonthlyEmi = loans.stream()
                .filter(l -> "ACTIVE".equals(l.getStatus()))
                .map(Loan::getMonthlyEmi)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalPaidAcrossLoans = items.stream()
                .map(LoanResponse::getTotalPaid)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long activeCount = loans.stream().filter(l -> "ACTIVE".equals(l.getStatus())).count();
        long closedCount = loans.stream().filter(l -> "CLOSED".equals(l.getStatus())).count();

        return LoanListResponse.builder()
                .items(items)
                .totalCount(items.size())
                .totalOutstanding(totalOutstanding)
                .totalMonthlyEmiCommitment(totalMonthlyEmi)
                .totalPaidAcrossLoans(totalPaidAcrossLoans)
                .activeCount(activeCount)
                .closedCount(closedCount)
                .build();
    }

    @Transactional(readOnly = true)
    public LoanResponse getById(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Loan loan = loanRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan record not found."));

        BigDecimal totalPaid = emiPaymentRepository.sumAmountPaidByLoanIdAndUserId(loan.getId(), user.getId());
        long paidCount = emiPaymentRepository.countByLoanIdAndUserId(loan.getId(), user.getId());
        return toLoanResponse(loan, totalPaid, paidCount);
    }

    @Transactional
    public LoanResponse update(String userEmail, Long id, LoanRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Loan loan = loanRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan record not found."));

        BigDecimal outstanding = request.getOutstandingAmount() != null
                ? request.getOutstandingAmount()
                : loan.getOutstandingAmount();

        String status = resolveStatus(request.getStatus(), outstanding);
        if ("CLOSED".equals(status)) {
            outstanding = BigDecimal.ZERO;
        }

        LocalDate nextDueDate = "CLOSED".equals(status)
                ? null
                : (request.getNextDueDate() != null
                        ? request.getNextDueDate()
                        : (loan.getNextDueDate() != null ? loan.getNextDueDate() : request.getStartDate().plusMonths(1)));

        loan.setLoanName(request.getLoanName().trim());
        loan.setPrincipalAmount(request.getPrincipalAmount());
        loan.setOutstandingAmount(outstanding);
        loan.setInterestRate(request.getInterestRate());
        loan.setDurationMonths(request.getDurationMonths());
        loan.setMonthlyEmi(request.getMonthlyEmi());
        loan.setStartDate(request.getStartDate());
        loan.setNextDueDate(nextDueDate);
        loan.setStatus(status);

        Loan saved = loanRepository.save(loan);
        BigDecimal totalPaid = emiPaymentRepository.sumAmountPaidByLoanIdAndUserId(saved.getId(), user.getId());
        long paidCount = emiPaymentRepository.countByLoanIdAndUserId(saved.getId(), user.getId());
        return toLoanResponse(saved, totalPaid, paidCount);
    }

    @Transactional
    public void delete(String userEmail, Long id) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Loan loan = loanRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan record not found."));
        loanRepository.delete(loan);
    }

    @Transactional
    public EmiPaymentResponse recordPayment(String userEmail, Long loanId, EmiPaymentRequest request) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        Loan loan = loanRepository.findByIdAndUserId(loanId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan record not found."));

        if ("CLOSED".equals(loan.getStatus()) || loan.getOutstandingAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidInputException("Cannot record an EMI payment on an already closed loan.");
        }

        BigDecimal amountPaid = request.getAmountPaid();
        BigDecimal remainingAfter = loan.getOutstandingAmount().subtract(amountPaid);
        if (remainingAfter.compareTo(BigDecimal.ZERO) < 0) {
            remainingAfter = BigDecimal.ZERO;
        }

        loan.setOutstandingAmount(remainingAfter);
        if (remainingAfter.compareTo(BigDecimal.ZERO) == 0) {
            loan.setStatus("CLOSED");
            loan.setNextDueDate(null);
        } else {
            LocalDate baseDueDate = loan.getNextDueDate() != null ? loan.getNextDueDate() : request.getPaymentDate();
            loan.setNextDueDate(baseDueDate.plusMonths(1));
        }

        EmiPayment payment = EmiPayment.builder()
                .loan(loan)
                .user(user)
                .amountPaid(amountPaid)
                .paymentDate(request.getPaymentDate())
                .paymentStatus("PAID")
                .notes(ledgerSupport.trimToNull(request.getNotes()))
                .build();

        loanRepository.save(loan);
        return toPaymentResponse(emiPaymentRepository.save(payment));
    }

    @Transactional(readOnly = true)
    public List<EmiPaymentResponse> getPayments(String userEmail, Long loanId) {
        User user = ledgerSupport.requireUserByEmail(userEmail);
        loanRepository.findByIdAndUserId(loanId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan record not found."));

        return emiPaymentRepository.findByLoanIdAndUserIdOrderByPaymentDateDescIdDesc(loanId, user.getId())
                .stream()
                .map(this::toPaymentResponse)
                .toList();
    }

    private String resolveStatus(String rawStatus, BigDecimal outstanding) {
        if (outstanding != null && outstanding.compareTo(BigDecimal.ZERO) == 0) {
            return "CLOSED";
        }
        String trimmed = ledgerSupport.trimToNull(rawStatus);
        if (trimmed == null) {
            return "ACTIVE";
        }
        return LedgerConstants.normalizeAllowedValue(trimmed, LedgerConstants.LOAN_STATUSES)
                .orElseThrow(() -> new InvalidInputException(
                        "Validation failed for loan.",
                        Map.of("status", "Loan status must be ACTIVE or CLOSED.")));
    }

    private LoanResponse toLoanResponse(Loan loan, BigDecimal totalPaid, long paidCount) {
        int remainingInstallments = 0;
        if ("ACTIVE".equals(loan.getStatus())
                && loan.getOutstandingAmount().compareTo(BigDecimal.ZERO) > 0
                && loan.getMonthlyEmi().compareTo(BigDecimal.ZERO) > 0) {
            remainingInstallments = loan.getOutstandingAmount()
                    .divide(loan.getMonthlyEmi(), 0, RoundingMode.CEILING)
                    .intValue();
        }

        return LoanResponse.builder()
                .id(loan.getId())
                .loanName(loan.getLoanName())
                .principalAmount(loan.getPrincipalAmount())
                .outstandingAmount(loan.getOutstandingAmount())
                .totalPaid(totalPaid)
                .interestRate(loan.getInterestRate())
                .durationMonths(loan.getDurationMonths())
                .monthlyEmi(loan.getMonthlyEmi())
                .remainingInstallments(remainingInstallments)
                .paidInstallmentsCount(paidCount)
                .startDate(loan.getStartDate())
                .nextDueDate(loan.getNextDueDate())
                .status(loan.getStatus())
                .createdAt(loan.getCreatedAt())
                .updatedAt(loan.getUpdatedAt())
                .build();
    }

    private EmiPaymentResponse toPaymentResponse(EmiPayment payment) {
        return EmiPaymentResponse.builder()
                .id(payment.getId())
                .loanId(payment.getLoan().getId())
                .amountPaid(payment.getAmountPaid())
                .paymentDate(payment.getPaymentDate())
                .paymentStatus(payment.getPaymentStatus())
                .notes(payment.getNotes())
                .createdAt(payment.getCreatedAt())
                .build();
    }

    private record PaymentSummary(BigDecimal totalPaid, long count) {
        private static final PaymentSummary EMPTY = new PaymentSummary(BigDecimal.ZERO, 0L);
    }
}
