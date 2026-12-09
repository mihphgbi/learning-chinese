package com.learningchinese.admin.auth;

import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ActiveProfiles("test")
@SpringBootTest(properties = {
        "ADMIN_BOOTSTRAP_EMAIL=ADMIN@example.test",
        "ADMIN_BOOTSTRAP_PASSWORD=first-test-password"
})
class AdminAccountsTests {

    @Autowired AdminAccounts accounts;
    @Autowired UserDetailsService users;
    @Autowired PasswordEncoder encoder;
    @Autowired Validator validator;
    @Autowired JdbcClient jdbc;

    @Test
    void bootstrapWritesOnlyAnAdminAndKeepsTheExistingPassword() throws Exception {
        var account = accounts.findByEmail("admin@example.test").orElseThrow();
        assertEquals("admin@example.test", account.email());
        assertNotEquals("first-test-password", account.passwordHash());
        assertTrue(encoder.matches("first-test-password", account.passwordHash()));
        assertEquals(0, jdbc.sql("SELECT COUNT(*) FROM app_users WHERE email = ?")
                .param(account.email()).query(Integer.class).single());

        new AdminBootstrap().createInitialAdmin(accounts, encoder, validator,
                "admin@example.test", "second-test-password").run(null);
        assertEquals(account, accounts.findByEmail(account.email()).orElseThrow());
    }

    @Test
    void learnerCredentialsDoNotGrantAdminAccess() {
        var email = "learner@example.test";
        jdbc.sql("""
                INSERT INTO app_users (id, display_name, provider, provider_subject, email, password_hash)
                VALUES ('e98cee15-849c-4377-a481-8fc6ee4d8a0c', 'Learner', 'system', ?, ?, ?)
                """).params(email, email, encoder.encode("learner-test-password")).update();

        assertThrows(UsernameNotFoundException.class, () -> users.loadUserByUsername(email));
    }
}
