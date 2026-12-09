package com.learningchinese.auth;

import java.sql.SQLException;
import java.util.UUID;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserAccountsMigrationTests {

    @Test
    void preservesExistingFormAndSocialAccountsWhenConsolidatingUsers() throws SQLException {
        var source = new DriverManagerDataSource("jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=MySQL", "sa", "");
        var passwords = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
        var jdbc = JdbcClient.create(source);
        var formId = UUID.randomUUID().toString();
        var socialId = UUID.randomUUID().toString();

        // Keep the in-memory database open across both Flyway runs.
        try (var connection = source.getConnection()) {
            Flyway.configure().dataSource(source).target("2").load().migrate();
            jdbc.sql("INSERT INTO app_users (id, display_name) VALUES (?, ?), (?, ?)")
                    .params(formId, "Form user", socialId, "Social user").update();
            jdbc.sql("INSERT INTO password_credentials (user_id, email, password_hash) VALUES (?, ?, ?)")
                    .params(formId, "learner@example.com", passwords.encode("legacy-password")).update();
            jdbc.sql("INSERT INTO oauth_identities (provider, provider_subject, user_id, email) VALUES (?, ?, ?, ?)")
                    .params("google", "existing-subject", socialId, "learner@example.com").update();

            Flyway.configure().dataSource(source).load().migrate();
            var accounts = new AuthAccounts(jdbc, passwords);
            var profile = accounts.authenticate("LEARNER@example.com", "legacy-password").orElseThrow();

            assertEquals(formId, profile.id());
            assertNull(profile.level());
            assertEquals("system", jdbc.sql("SELECT provider FROM app_users WHERE id = ?")
                    .param(formId).query(String.class).single());
            assertEquals(socialId, accounts.socialSignIn("google", "existing-subject", "Ignored", null).id());
            assertEquals(9, accounts.listLevels().size());
            assertTrue(accounts.updateLevel(formId, 9));
            assertEquals("HSK9", accounts.findProfile(formId).orElseThrow().level().code());
        }
    }
}
