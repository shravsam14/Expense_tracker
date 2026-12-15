package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
public class CategoryBreakdownResponse {

    private final LocalDate startDate;
    private final LocalDate endDate;
    private final BigDecimal totalAmount;
    private final List<CategorySlice> categories;

    @Getter
    @Builder
    public static class CategorySlice {
        private final String category;
        private final BigDecimal amount;
        private final BigDecimal percentage;
        private final int transactionCount;
        private final BigDecimal previousPeriodAmount;
    }
}
