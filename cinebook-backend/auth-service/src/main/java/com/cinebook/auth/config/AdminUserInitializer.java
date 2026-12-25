package com.cinebook.auth.config;

import com.cinebook.auth.entity.User;
import com.cinebook.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminUserInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${cinebook.admin.email:admin@cinebook.com}")
    private String adminEmail;

    @Value("${cinebook.admin.password:Admin123!}")
    private String adminPassword;

    @Override
    public void run(ApplicationArguments args) {
        String email = adminEmail.trim().toLowerCase();
        userRepository.findByEmail(email).ifPresentOrElse(user -> {
            if (!"SUPER_ADMIN".equals(user.getRole())) {
                user.setRole("SUPER_ADMIN");
                userRepository.save(user);
            }
        }, () -> userRepository.save(User.builder()
                .name("Cinebook Admin")
                .email(email)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .role("SUPER_ADMIN")
                .enabled(true)
                .build()));
    }
}
