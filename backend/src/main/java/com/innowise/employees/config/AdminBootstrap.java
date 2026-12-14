package com.innowise.employees.config;

import com.innowise.employees.employee.EmployeeRepository;
import com.innowise.employees.employee.EmployeeRole;
import com.innowise.employees.employee.EmployeeService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class AdminBootstrap implements ApplicationRunner {
    private final EmployeeRepository repository;
    private final EmployeeService employeeService;
    private final String email;
    private final String password;

    public AdminBootstrap(
            EmployeeRepository repository,
            EmployeeService employeeService,
            @Value("${app.admin.email:}") String email,
            @Value("${app.admin.password:}") String password) {
        this.repository = repository;
        this.employeeService = employeeService;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank()) return;
        if (email.isBlank() || password.isBlank()) {
            throw new IllegalStateException("Set both APP_ADMIN_EMAIL and APP_ADMIN_PASSWORD to bootstrap the administrator");
        }
        if (password.length() < 12) {
            throw new IllegalStateException("APP_ADMIN_PASSWORD must contain at least 12 characters");
        }
        if (!repository.existsByRole(EmployeeRole.ADMIN)) {
            employeeService.createAdministrator("Workspace Admin", email, password);
        }
    }
}
