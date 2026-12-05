package com.enterprise.asset_management;

import com.enterprise.asset_management.department.model.Department;
import com.enterprise.asset_management.department.repository.DepartmentRepository;
import com.enterprise.asset_management.employee.model.Employee;
import com.enterprise.asset_management.employee.repository.EmployeeRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
// import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
class AssetWorkflowIntegrationTest {

        // 1. Spin up a temporary MySQL 8 container (Flyway runs automatically on
        // startup)
        @Container
        @ServiceConnection
        static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0");

        // 2. Spin up a temporary Redis 7 container for caching
        @Container
        @ServiceConnection(name = "redis")
        static GenericContainer<?> redis = new GenericContainer<>("redis:7-alpine")
                        .withExposedPorts(6379);

        @Autowired
        private MockMvc mockMvc;

        // Replace:
        // @Autowired
        // private ObjectMapper objectMapper;

        // With:
        private final ObjectMapper objectMapper = new ObjectMapper();

        @Autowired
        private DepartmentRepository departmentRepository;

        @Autowired
        private EmployeeRepository employeeRepository;

        @Test
        void fullAssetCheckoutAndConflictFlow() throws Exception {
                // Step A: Log in with the seeded 'admin' account from DataInitializer to get a
                // JWT
                String loginJson = objectMapper.writeValueAsString(Map.of(
                                "username", "admin",
                                "password", "Admin@123"));

                MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(loginJson))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.token").isNotEmpty())
                                .andReturn();

                JsonNode loginResponse = objectMapper.readTree(loginResult.getResponse().getContentAsString());
                String jwtToken = loginResponse.get("token").asText();

                // Step B: Create a target employee in the test database to receive an asset
                Department dept = departmentRepository.findAll().get(0);
                Employee targetEmployee = employeeRepository.save(
                                Employee.builder()
                                                .firstName("Test")
                                                .lastName("Recipient")
                                                .email("recipient@company.com")
                                                .department(dept)
                                                .build());

                // Step C: Create a new Asset via POST /api/v1/assets using our JWT
                String createAssetJson = objectMapper.writeValueAsString(Map.of(
                                "name", "ThinkPad X1 Carbon",
                                "serialNumber", "TP-TEST-9001",
                                "assetType", "LAPTOP"));

                MvcResult assetResult = mockMvc.perform(post("/api/assets")
                                .header("Authorization", "Bearer " + jwtToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(createAssetJson))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.status").value("AVAILABLE"))
                                .andReturn();

                Long assetId = objectMapper.readTree(assetResult.getResponse().getContentAsString())
                                .get("id").asLong();

                // Step D: Check out the asset to the employee -> Should succeed (201 Created)
                String checkoutJson = objectMapper.writeValueAsString(Map.of(
                                "assetId", assetId,
                                "employeeId", targetEmployee.getId(),
                                "notes", "Issued during automated integration test"));

                mockMvc.perform(post("/api/assignments/checkout")
                                .header("Authorization", "Bearer " + jwtToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(checkoutJson))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.status").value("ACTIVE"));

                // Step E: Try checking out the SAME asset again -> Should fail with 409
                // Conflict
                // Step E: Try checking out the SAME asset again -> Should fail with 422
                // Unprocessable Entity
                mockMvc.perform(post("/api/assignments/checkout")
                                .header("Authorization", "Bearer " + jwtToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(checkoutJson))
                                .andExpect(status().isUnprocessableEntity())
                                .andExpect(jsonPath("$.detail")
                                                .value("Asset cannot be checked out. Current status: ASSIGNED"));
        }
}