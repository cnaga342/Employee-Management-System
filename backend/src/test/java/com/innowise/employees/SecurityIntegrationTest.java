package com.innowise.employees;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:employees;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.admin.email=admin@example.test",
        "app.admin.password=local-test-password-123"
})
@Transactional
class SecurityIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void csrfBootstrapIsAvailableBeforeLogin() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void employeeCanRegisterButCannotReadAdminDirectory() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType("application/json")
                        .content("""
                                {
                                  "fullName": "Taylor Employee",
                                  "email": "taylor@example.test",
                                  "password": "employee-password"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("EMPLOYEE"));

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .param("email", "taylor@example.test")
                        .param("password", "employee-password"))
                .andExpect(status().isOk())
                .andReturn();

        mockMvc.perform(get("/api/employees")
                        .session((MockHttpSession) login.getRequest().getSession(false)))
                .andExpect(status().isForbidden());
    }

    @Test
    void administratorCanReadDirectory() throws Exception {
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .param("email", "admin@example.test")
                        .param("password", "local-test-password-123"))
                .andExpect(status().isOk())
                .andReturn();

        mockMvc.perform(get("/api/employees")
                        .session((MockHttpSession) login.getRequest().getSession(false)))
                .andExpect(status().isOk());
    }
}
