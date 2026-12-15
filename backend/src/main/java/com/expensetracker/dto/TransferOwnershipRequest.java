package com.expensetracker.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TransferOwnershipRequest {

    @NotNull(message = "Please select a member to transfer ownership to.")
    private Long newOwnerMemberId;
}
