package com.expensetracker.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AcceptInvitationRequest {

    private Long invitationId;
    private String token;
}
