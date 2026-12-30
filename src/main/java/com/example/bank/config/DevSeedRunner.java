package com.example.bank.config;

import com.example.bank.jpa.entity.UserEntity;
import com.example.bank.jpa.entity.UserRole;
import com.example.bank.jpa.repository.UserJpaRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.UUID;

@Configuration
@Profile("!prod")
public class DevSeedRunner {

    private static final Logger log =
            LoggerFactory.getLogger(DevSeedRunner.class);

    @Bean
    CommandLineRunner seedUsers(
            UserJpaRepository userRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {

            createUserIfMissing(
                    userRepository,
                    passwordEncoder,
                    "Bank Administrator",
                    "admin@bank.local",
                    "admin123",
                    UserRole.ADMIN
            );

            createUserIfMissing(
                    userRepository,
                    passwordEncoder,
                    "Bank Teller",
                    "teller@bank.local",
                    "teller123",
                    UserRole.TELLER
            );

            createUserIfMissing(
                    userRepository,
                    passwordEncoder,
                    "Alice Customer",
                    "alice@mail.com",
                    "alice123",
                    UserRole.CUSTOMER
            );

            log.info("Development user seeding completed.");
        };
    }

    private void createUserIfMissing(
            UserJpaRepository userRepository,
            PasswordEncoder passwordEncoder,
            String name,
            String email,
            String password,
            UserRole role) {

        if (userRepository.findByEmail(email).isPresent()) {
            log.info(
                    "Seed user already exists. Skipping: {}",
                    email
            );
            return;
        }

        UserEntity user = new UserEntity();

        user.setId(UUID.randomUUID().toString().replace("-", ""));
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);

        userRepository.save(user);

        log.info(
                "Created development user: {} ({})",
                email,
                role
        );
    }
}