package com.expensetracker.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FamilyRequest {

    @NotBlank(message = "Family name is required.")
    @Size(min = 2, max = 120, message = "Family name must be between 2 and 120 characters.")
    private String familyName;
}
