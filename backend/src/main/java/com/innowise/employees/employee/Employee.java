package com.innowise.employees.employee;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "employees")
public class Employee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 190)
    private String email;

    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EmployeeRole role;

    @Column(length = 120)
    private String jobTitle;

    @Column(length = 100)
    private String department;

    @Column(length = 120)
    private String location;

    @Column(nullable = false, length = 30)
    private String employmentType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EmployeeStatus status;

    @Column(nullable = false)
    private LocalDate dateJoined;

    protected Employee() {
    }

    public Employee(String fullName, String email, String passwordHash, EmployeeRole role,
                    String jobTitle, String department, String location, String employmentType,
                    EmployeeStatus status, LocalDate dateJoined) {
        this.fullName = fullName;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.jobTitle = jobTitle;
        this.department = department;
        this.location = location;
        this.employmentType = employmentType;
        this.status = status;
        this.dateJoined = dateJoined;
    }

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public EmployeeRole getRole() { return role; }
    public String getJobTitle() { return jobTitle; }
    public String getDepartment() { return department; }
    public String getLocation() { return location; }
    public String getEmploymentType() { return employmentType; }
    public EmployeeStatus getStatus() { return status; }
    public LocalDate getDateJoined() { return dateJoined; }

    public void updateDetails(String fullName, String jobTitle, String department, String location,
                             String employmentType, EmployeeStatus status, LocalDate dateJoined) {
        this.fullName = fullName;
        this.jobTitle = jobTitle;
        this.department = department;
        this.location = location;
        this.employmentType = employmentType;
        this.status = status;
        this.dateJoined = dateJoined;
    }
}
