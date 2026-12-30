package com.example.bank.web;

import com.example.bank.jpa.entity.UserEntity;
import com.example.bank.jpa.entity.UserRole;
import com.example.bank.jpa.repository.UserJpaRepository;
import com.example.bank.security.JwtService;
import com.example.bank.web.dto.auth.AuthResponse;
import com.example.bank.web.dto.auth.CustomerDto;
import com.example.bank.web.dto.auth.LoginRequest;
import com.example.bank.web.dto.auth.RegisterRequest;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserJpaRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            UserJpaRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // =====================================
    // REGISTER NEW CUSTOMER
    // =====================================

    @PostMapping("/register")
    @Transactional
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "code", "EMAIL_ALREADY_EXISTS",
                            "message", "An account with this email already exists"
                    ));
        }

        UserEntity user = new UserEntity();

        user.setId(UUID.randomUUID().toString().replace("-", ""));
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));

        // Public registration can only create CUSTOMER accounts.
        user.setRole(UserRole.CUSTOMER);

        UserEntity savedUser = userRepository.save(user);

        String token = jwtService.generateToken(savedUser);

        AuthResponse response = new AuthResponse(
                token,
                toCustomerDto(savedUser)
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // =====================================
    // LOGIN
    // =====================================

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        UserEntity user = userRepository
                .findByEmail(email)
                .orElse(null);

        if (user == null
                || user.getPasswordHash() == null
                || !passwordEncoder.matches(
                        request.password(),
                        user.getPasswordHash())) {

            return unauthorized();
        }

        String token = jwtService.generateToken(user);

        return ResponseEntity.ok(
                new AuthResponse(
                        token,
                        toCustomerDto(user)
                )
        );
    }

    // =====================================
    // SET PASSWORD FOR EXISTING CUSTOMER
    // PRESERVED FROM PREVIOUS PHASE
    // =====================================

    @PostMapping("/setup-password")
    @Transactional
    public ResponseEntity<?> setupPassword(
            @RequestBody PasswordSetupRequest request) {

        String setupKey = System.getenv("BANK_PASSWORD_SETUP_KEY");

        if (setupKey == null || setupKey.isBlank()
                || request.setupKey() == null
                || !setupKey.equals(request.setupKey())) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            "Password setup not authorized"
                    ));
        }

        if (request.email() == null || request.password() == null
                || request.password().length() < 8
                || request.password().length() > 72) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "Enter a valid email and password of 8-72 characters"
                    ));
        }

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        UserEntity customer = userRepository
                .findByEmail(email)
                .orElse(null);

        if (customer == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Customer not found"));
        }

        if (customer.getPasswordHash() != null
                && !customer.getPasswordHash().isBlank()) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "message",
                            "Password is already configured"
                    ));
        }

        customer.setPasswordHash(
                passwordEncoder.encode(request.password())
        );

        userRepository.save(customer);

        return ResponseEntity.ok(
                Map.of("message", "Password configured successfully")
        );
    }

    // =====================================
    // RESPONSE HELPERS
    // =====================================

    private CustomerDto toCustomerDto(UserEntity user) {

        return new CustomerDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name()
        );
    }

    private ResponseEntity<?> unauthorized() {

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                        "code", "UNAUTHORIZED",
                        "message", "Invalid email or password"
                ));
    }

    public record PasswordSetupRequest(
            String email,
            String password,
            String setupKey
    ) {}
}