package com.learningchinese.repository.user;

import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.jdbc.datasource.init.ScriptUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;

class UserRefreshTokenMigrationTests {

    @Test
    void renamingTheTablePreservesAnExistingRefreshToken() throws SQLException {
        var source = new DriverManagerDataSource("jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=MySQL", "sa", "");
        var jdbc = JdbcClient.create(source);
        var tokens = new UserRefreshTokenRepository(jdbc);
        String userId = UUID.randomUUID().toString();
        String tokenId = UUID.randomUUID().toString();
        String refreshHash = "ab".repeat(32);
        Instant now = Instant.now().truncatedTo(ChronoUnit.SECONDS);
        Instant expiresAt = now.plusSeconds(600);

        try (var connection = source.getConnection()) {
            new ResourceDatabasePopulator(new ClassPathResource("db/schema.sql")).populate(connection);
            jdbc.sql("ALTER TABLE user_refresh_tokens RENAME TO learner_login_sessions").update();
            jdbc.sql("""
                    INSERT INTO app_users (id, display_name, provider, provider_subject, email, password_hash)
                    VALUES (?, 'Test user', 'system', 'test@example.com', 'test@example.com', 'existing-hash')
                    """).param(userId).update();
            jdbc.sql("""
                    INSERT INTO learner_login_sessions (id, user_id, refresh_token_hash, expires_at)
                    VALUES (?, ?, ?, ?)
                    """).params(tokenId, userId, refreshHash, Timestamp.from(expiresAt)).update();

            ScriptUtils.executeSqlScript(connection,
                    new ClassPathResource("db/migration/V14__rename_user_refresh_tokens.sql"));

            assertEquals(new UserRefreshTokenRepository.RefreshGrant(userId, expiresAt),
                    tokens.findActive(refreshHash, now).orElseThrow());
        }
    }
}
