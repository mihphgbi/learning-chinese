package com.learningchinese.admin.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ActiveProfiles("test")
@SpringBootTest
class AdminAccountsTests {

    @Autowired AdminProvisioningController provisioning;
    @Autowired AdminAccounts accounts;
    @Autowired UserDetailsService users;
    @Autowired PasswordEncoder encoder;
    @Autowired JdbcClient jdbc;

    @Test
    void provisioningWritesOnlyAnAdminAndKeepsTheExistingPasswordOnConflict() {
        var profile = provisioning.create(new AdminProvisioningController.CreateAccount("TEST-ADMIN", "first-test-password", null));
        var account = accounts.findByUsername("test-admin").orElseThrow();
        assertEquals("test-admin", profile.username());
        assertNotEquals("first-test-password", account.passwordHash());
        assertTrue(encoder.matches("first-test-password", account.passwordHash()));
        assertEquals(0, jdbc.sql("SELECT COUNT(*) FROM app_users WHERE id = ?")
                .param(account.id()).query(Integer.class).single());

        var conflict = assertThrows(ResponseStatusException.class, () -> provisioning.create(
                new AdminProvisioningController.CreateAccount("test-admin", "second-test-password", null)));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());
        assertEquals(account, accounts.findByUsername(account.username()).orElseThrow());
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
