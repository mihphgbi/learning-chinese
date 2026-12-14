package com.learningchinese.repository.user;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

import com.learningchinese.model.user.UserLevel;
import com.learningchinese.model.user.UserProfile;
import com.learningchinese.config.SqlQueries;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {

    private final JdbcClient jdbc;

    UserRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Credentials> findCredentials(String email) {
        return jdbc.sql(SqlQueries.readSql("user/find-password-credentials.sql"))
                .param("email", email)
                .query((row, index) -> new Credentials(readProfile(row, index), row.getString("password_hash")))
                .optional();
    }

    public Optional<UserProfile> findProfile(String userId) {
        return jdbc.sql(SqlQueries.readSql("user/find-profile.sql"))
                .param("userId", userId)
                .query(UserRepository::readProfile)
                .optional();
    }

    public List<UserLevel> listLevels() {
        return jdbc.sql(SqlQueries.readSql("user/list-user-levels.sql"))
                .query((row, index) -> new UserLevel(row.getInt("id"), row.getString("code")))
                .list();
    }

    public boolean levelExists(int levelId) {
        return jdbc.sql(SqlQueries.readSql("user/find-user-level.sql"))
                .param("levelId", levelId)
                .query(Integer.class)
                .optional()
                .isPresent();
    }

    public boolean updateLevel(String userId, int levelId) {
        return jdbc.sql(SqlQueries.readSql("user/update-user-level.sql"))
                .param("levelId", levelId)
                .param("userId", userId)
                .update() == 1;
    }

    public void insertUser(UserProfile user, String email, String passwordHash) {
        jdbc.sql(SqlQueries.readSql("user/insert-user.sql"))
                .param("id", user.id())
                .param("name", user.displayName())
                .param("email", email)
                .param("passwordHash", passwordHash)
                .update();
    }

    private static UserProfile readProfile(ResultSet row, int index) throws SQLException {
        Integer levelId = row.getObject("level_id", Integer.class);
        var level = levelId == null ? null : new UserLevel(levelId, row.getString("level_code"));
        return new UserProfile(row.getString("id"), row.getString("display_name"), level);
    }

    public record Credentials(UserProfile profile, String passwordHash) { }
}
