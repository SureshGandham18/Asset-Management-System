package com.enterprise.asset_management.common.config;

import com.enterprise.asset_management.department.model.Department;
import com.enterprise.asset_management.department.repository.DepartmentRepository;
import com.enterprise.asset_management.employee.model.Employee;
import com.enterprise.asset_management.employee.repository.EmployeeRepository;
import com.enterprise.asset_management.security.model.Role;
import com.enterprise.asset_management.security.model.User;
import com.enterprise.asset_management.security.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Slf4j
@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner seedDefaultAdmin(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            EmployeeRepository employeeRepository,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            if (userRepository.findByUsername("admin").isPresent()) {
                log.info("Default 'admin' user already exists. Skipping seed.");
                return;
            }

            Department itDept = departmentRepository.findAll().stream()
                    .findFirst()
                    .orElseGet(() -> departmentRepository.save(
                            Department.builder()
                                    .name("IT Operations")
                                    .code("ITOPS")
                                    .build()
                    ));

            String adminEmail = "admin@company.com";
            if (!employeeRepository.existsByEmailIgnoreCase(adminEmail)) {
                employeeRepository.save(
                        Employee.builder()
                                .firstName("System")
                                .lastName("Admin")
                                .email(adminEmail)
                                .department(itDept)
                                .build()
                );
            }

            userRepository.save(
                    User.builder()
                            .username("admin")
                            .email(adminEmail)
                            .password(passwordEncoder.encode("Admin@123"))
                            .role(Role.ROLE_ADMIN)
                            .enabled(true)
                            .build()
            );

            log.info("Seeded default admin account -> username: 'admin', password: 'Admin@123'");
        };
    }
}