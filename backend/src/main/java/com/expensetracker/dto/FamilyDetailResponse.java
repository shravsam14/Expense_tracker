package com.expensetracker.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
public class FamilyDetailResponse {

    private final Long id;
    private final String familyName;
    private final String myRole;
    private final Instant createdAt;
    private final List<FamilyMemberResponse> members;
    private final List<FamilyInvitationResponse> pendingInvitations;
    private final PersonalSummary personalSummary;
    private final FamilySharedSummary familySharedSummary;

    @Getter
    @Builder
    public static class PersonalSummary {
        private final BigDecimal totalPersonalExpenses;
        private final BigDecimal totalPersonalIncome;
    }

    @Getter
    @Builder
    public static class FamilySharedSummary {
        private final BigDecimal combinedSharedExpenses;
        private final int sharedExpensesCount;
        private final int sharedBudgetsCount;
        private final List<MemberSpending> memberSpending;
        private final List<SharedExpenseItem> sharedExpenses;
        private final List<SharedBudgetItem> sharedBudgets;
    }

    @Getter
    @Builder
    public static class MemberSpending {
        private final Long userId;
        private final String memberName;
        private final BigDecimal sharedSpent;
        private final int transactionCount;
    }

    @Getter
    @Builder
    public static class SharedExpenseItem {
        private final Long id;
        private final Long ownerUserId;
        private final String ownerName;
        private final BigDecimal amount;
        private final String category;
        private final String description;
        private final LocalDate transactionDate;
        private final String paymentMethod;
        private final boolean mine;
    }

    @Getter
    @Builder
    public static class SharedBudgetItem {
        private final Long id;
        private final String ownerName;
        private final String name;
        private final BigDecimal amountLimit;
        private final BigDecimal sharedSpent;
        private final String period;
        private final String category;
        private final LocalDate startDate;
        private final LocalDate endDate;
    }
}
