package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

/**
 * User loans listing with aggregate debt and monthly EMI commitment.
 */
@Getter
@Builder
public class LoanListResponse {

    private final List<LoanResponse> items;
    private final int totalCount;
    private final BigDecimal totalOutstanding;
    private final BigDecimal totalMonthlyEmiCommitment;
    private final BigDecimal totalPaidAcrossLoans;
    private final long activeCount;
    private final long closedCount;
}
