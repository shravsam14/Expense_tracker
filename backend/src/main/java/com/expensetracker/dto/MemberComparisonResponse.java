package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Builder
public class MemberComparisonResponse {

    private final boolean hasFamily;
    private final Long familyId;
    private final String familyName;
    private final List<FamilySummaryResponse> availableFamilies;
    private final BigDecimal combinedSharedExpenses;
    private final List<MemberShare> members;
    private final List<FamilyDetailResponse.SharedBudgetItem> sharedBudgets;

    @Getter
    @Builder
    public static class MemberShare {
        private final Long userId;
        private final String memberName;
        private final BigDecimal sharedSpent;
        private final int transactionCount;
        private final BigDecimal sharePercentage;
    }
}
