package com.enterprise.asset_management.security.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.enterprise.asset_management.security.model.Role;
import com.enterprise.asset_management.security.model.User;


public interface  UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmailIgnoreCase(String email);
    List<User> findByRoleAndEnabledTrue(Role role);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findByRoleIn(Collection<Role> roles);
}
