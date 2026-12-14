package com.innowise.employees.employee;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record EmployeeRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Email @Size(max = 190) String email,
        @Size(min = 8, max = 72) String password,
        @Size(max = 120) String jobTitle,
        @Size(max = 100) String department,
        @Size(max = 120) String location,
        @Size(max = 30) String employmentType,
        EmployeeStatus status,
        LocalDate dateJoined) {
}
