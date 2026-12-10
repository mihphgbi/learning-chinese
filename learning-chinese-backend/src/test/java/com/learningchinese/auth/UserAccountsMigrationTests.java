package com.learningchinese.auth;

import java.sql.SQLException;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ScriptUtils;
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

        // Keep the in-memory database open while applying the SQL and checking the accounts.
        try (var connection = source.getConnection()) {
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/migration/V1__create_auth_tables.sql"));
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/migration/V2__create_session_tables.sql"));
            jdbc.sql("INSERT INTO app_users (id, display_name) VALUES (?, ?), (?, ?)")
                    .params(formId, "Form user", socialId, "Social user").update();
            jdbc.sql("INSERT INTO password_credentials (user_id, email, password_hash) VALUES (?, ?, ?)")
                    .params(formId, "learner@example.com", passwords.encode("legacy-password")).update();
            jdbc.sql("INSERT INTO oauth_identities (provider, provider_subject, user_id, email) VALUES (?, ?, ?, ?)")
                    .params("google", "existing-subject", socialId, "learner@example.com").update();

            ScriptUtils.executeSqlScript(connection,
                    new ClassPathResource("db/migration/V3__consolidate_user_accounts_and_add_levels.sql"));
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
