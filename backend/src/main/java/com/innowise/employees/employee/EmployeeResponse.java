package com.innowise.employees.employee;

import java.time.LocalDate;

public record EmployeeResponse(
        Long id,
        String fullName,
        String email,
        EmployeeRole role,
        String jobTitle,
        String department,
        String location,
        String employmentType,
        EmployeeStatus status,
        LocalDate dateJoined) {
    public static EmployeeResponse from(Employee employee) {
        return new EmployeeResponse(
                employee.getId(),
                employee.getFullName(),
                employee.getEmail(),
                employee.getRole(),
                employee.getJobTitle(),
                employee.getDepartment(),
                employee.getLocation(),
                employee.getEmploymentType(),
                employee.getStatus(),
                employee.getDateJoined());
    }
}
