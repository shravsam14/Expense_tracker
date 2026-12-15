package com.expensetracker.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FamilyInviteRequest {

    @NotBlank(message = "Invited email is required.")
    @Email(message = "Please enter a valid email address.")
    private String invitedEmail;

    private String role = "MEMBER";
}
