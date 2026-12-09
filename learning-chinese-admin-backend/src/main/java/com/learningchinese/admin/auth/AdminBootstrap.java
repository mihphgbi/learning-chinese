package com.learningchinese.admin.auth;

import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration(proxyBeanMethods = false)
class AdminBootstrap {

    @Bean
    ApplicationRunner createInitialAdmin(AdminAccounts accounts, PasswordEncoder encoder, Validator validator,
            @Value("${ADMIN_BOOTSTRAP_EMAIL:}") String email,
            @Value("${ADMIN_BOOTSTRAP_PASSWORD:}") String password) {
        return arguments -> {
            if (email.isBlank() && password.isEmpty()) {
                return;
            }

            var credentials = new Credentials(AdminAccounts.normalizeEmail(email), password);
            if (!validator.validate(credentials).isEmpty()) {
                throw new IllegalStateException("Set a valid ADMIN_BOOTSTRAP_EMAIL and an ADMIN_BOOTSTRAP_PASSWORD of 12 to 128 characters");
            }
            if (accounts.findByEmail(credentials.email()).isEmpty()) {
                try {
                    accounts.create(credentials.email(), encoder.encode(credentials.password()));
                } catch (DuplicateKeyException exception) {
                    if (accounts.findByEmail(credentials.email()).isEmpty()) {
                        throw exception;
                    }
                }
            }
        };
    }

    private record Credentials(@NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 12, max = 128) String password) { }
}
