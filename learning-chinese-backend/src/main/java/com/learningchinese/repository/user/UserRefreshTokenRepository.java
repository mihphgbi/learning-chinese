package com.learningchinese.repository.user;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;

import com.learningchinese.config.SqlQueries;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class UserRefreshTokenRepository {

    private final JdbcClient jdbc;

    UserRefreshTokenRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(String id, String userId, String tokenHash, Instant expiresAt) {
        jdbc.sql(SqlQueries.readSql("user/insert-refresh-token.sql"))
                .param("id", id).param("userId", userId).param("tokenHash", tokenHash)
                .param("expiresAt", Timestamp.from(expiresAt)).update();
    }

    public Optional<RefreshGrant> findActive(String tokenHash, Instant now) {
        return jdbc.sql(SqlQueries.readSql("user/find-refresh-token.sql"))
                .param("tokenHash", tokenHash).param("now", Timestamp.from(now))
                .query((row, index) -> new RefreshGrant(row.getString("user_id"),
                        row.getTimestamp("expires_at").toInstant())).optional();
    }

    public boolean rotate(String oldHash, String newHash, Instant now) {
        return jdbc.sql(SqlQueries.readSql("user/rotate-refresh-token.sql"))
                .param("oldHash", oldHash).param("newHash", newHash)
                .param("now", Timestamp.from(now)).update() == 1;
    }

    public void delete(String tokenHash) {
        jdbc.sql(SqlQueries.readSql("user/delete-refresh-token.sql"))
                .param("tokenHash", tokenHash).update();
    }

    public void deleteExpired(Instant now) {
        jdbc.sql(SqlQueries.readSql("user/delete-expired-refresh-tokens.sql"))
                .param("now", Timestamp.from(now)).update();
    }

    public record RefreshGrant(String userId, Instant expiresAt) { }
}
