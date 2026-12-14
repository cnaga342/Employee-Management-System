package com.innowise.employees.employee;

import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EmployeeService {
    private final EmployeeRepository repository;
    private final PasswordEncoder passwordEncoder;

    public EmployeeService(EmployeeRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> findAll() {
        return repository.findAllByOrderByFullNameAsc().stream().map(EmployeeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public EmployeeResponse findByEmail(String email) {
        return EmployeeResponse.from(repository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    @Transactional
    public EmployeeResponse register(String fullName, String email, String password) {
        ensureEmailAvailable(email);
        Employee employee = new Employee(
                fullName.trim(), normalizeEmail(email), passwordEncoder.encode(password),
                EmployeeRole.EMPLOYEE, "", "", "", "Full-time",
                EmployeeStatus.ONBOARDING, LocalDate.now());
        return EmployeeResponse.from(repository.save(employee));
    }

    @Transactional
    public EmployeeResponse create(EmployeeRequest request) {
        ensureEmailAvailable(request.email());
        if (request.password() == null || request.password().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A temporary password is required");
        }
        Employee employee = new Employee(
                request.fullName().trim(), normalizeEmail(request.email()),
                passwordEncoder.encode(request.password()), EmployeeRole.EMPLOYEE,
                valueOrEmpty(request.jobTitle()), valueOrEmpty(request.department()),
                valueOrEmpty(request.location()), valueOrDefault(request.employmentType(), "Full-time"),
                valueOrDefault(request.status(), EmployeeStatus.ONBOARDING),
                valueOrDefault(request.dateJoined(), LocalDate.now()));
        return EmployeeResponse.from(repository.save(employee));
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee employee = getEmployee(id);
        employee.updateDetails(
                request.fullName().trim(),
                valueOrEmpty(request.jobTitle()),
                valueOrEmpty(request.department()),
                valueOrEmpty(request.location()),
                valueOrDefault(request.employmentType(), "Full-time"),
                valueOrDefault(request.status(), EmployeeStatus.ACTIVE),
                valueOrDefault(request.dateJoined(), employee.getDateJoined()));
        return EmployeeResponse.from(employee);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(getEmployee(id));
    }

    @Transactional
    public Employee createAdministrator(String fullName, String email, String password) {
        return repository.save(new Employee(
                fullName, normalizeEmail(email), passwordEncoder.encode(password),
                EmployeeRole.ADMIN, "Workspace administrator", "People", "",
                "Full-time", EmployeeStatus.ACTIVE, LocalDate.now()));
    }

    private Employee getEmployee(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
    }

    private void ensureEmailAvailable(String email) {
        if (repository.existsByEmailIgnoreCase(email.trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with that email already exists");
        }
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private static String valueOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private static String valueOrDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static <T> T valueOrDefault(T value, T fallback) {
        return value == null ? fallback : value;
    }
}
