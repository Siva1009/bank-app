package com.example.bank.security;

import com.example.bank.jpa.entity.UserEntity;
import com.example.bank.jpa.repository.UserJpaRepository;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class BankUserDetailsService implements UserDetailsService {

    private final UserJpaRepository userRepository;

    public BankUserDetailsService(UserJpaRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        UserEntity user = userRepository.findByEmail(email.trim())
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "User not found: " + email
                        )
                );

        String password = user.getPasswordHash() == null
                ? ""
                : user.getPasswordHash();

        return User.withUsername(user.getEmail())
                .password(password)
                .roles(user.getRole().name())
                .build();
    }
}