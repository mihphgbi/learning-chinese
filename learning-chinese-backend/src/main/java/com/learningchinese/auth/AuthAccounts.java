package com.learningchinese.auth;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
class AuthAccounts {

    private static final String INSERT_USER = loadQuery("insert-user");
    private static final String FIND_CREDENTIALS = loadQuery("find-password-credentials");
    private static final String FIND_PROFILE = loadQuery("find-profile");
    private static final String FIND_OAUTH_PROFILE = loadQuery("find-oauth-profile");
    private static final String LIST_LEVELS = loadQuery("list-user-levels");
    private static final String FIND_LEVEL = loadQuery("find-user-level");
    private static final String UPDATE_LEVEL = loadQuery("update-user-level");

    private final JdbcClient jdbc;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    AuthAccounts(JdbcClient jdbc, PasswordEncoder passwords) {
        this.jdbc = jdbc;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    Profile register(String displayName, String email, String password) {
        String normalizedEmail = normalizeEmail(email);
        return createUser(displayName.strip(), "system", normalizedEmail, normalizedEmail, passwords.encode(password));
    }

    Optional<Profile> authenticate(String email, String password) {
        var credentials = jdbc.sql(FIND_CREDENTIALS)
                .param(normalizeEmail(email))
                .query((row, index) -> new Credentials(readProfile(row, index), row.getString("password_hash")))
                .optional();
        String hash = credentials.map(Credentials::passwordHash).orElse(dummyHash);
        return passwords.matches(password, hash) ? credentials.map(Credentials::profile) : Optional.empty();
    }

    Optional<Profile> findProfile(String id) {
        return jdbc.sql(FIND_PROFILE)
                .param(id)
                .query(AuthAccounts::readProfile)
                .optional();
    }

    List<Level> listLevels() {
        return jdbc.sql(LIST_LEVELS).query((row, index) -> new Level(row.getInt("id"), row.getString("code"))).list();
    }

    boolean levelExists(int levelId) {
        return jdbc.sql(FIND_LEVEL).param(levelId).query(Integer.class).optional().isPresent();
    }

    boolean updateLevel(String userId, int levelId) {
        return jdbc.sql(UPDATE_LEVEL).params(levelId, userId).update() == 1;
    }

    Profile socialSignIn(String provider, String subject, String name, String email) {
        try {
            return findSocialProfile(provider, subject)
                    .orElseGet(() -> createUser(name, provider, subject, email, null));
        } catch (DuplicateKeyException exception) {
            // Another callback may have created this identity while our transaction was running.
            return findSocialProfile(provider, subject).orElseThrow(() -> exception);
        }
    }

    private Optional<Profile> findSocialProfile(String provider, String subject) {
        return jdbc.sql(FIND_OAUTH_PROFILE)
                .params(provider, subject)
                .query(AuthAccounts::readProfile)
                .optional();
    }

    private Profile createUser(String name, String provider, String subject, String email, String passwordHash) {
        var user = new Profile(UUID.randomUUID().toString(), name, null);
        jdbc.sql(INSERT_USER)
                .param("id", user.id())
                .param("name", user.displayName())
                .param("provider", provider)
                .param("subject", subject)
                .param("email", email, Types.VARCHAR)
                .param("passwordHash", passwordHash, Types.VARCHAR)
                .update();
        return user;
    }

    private static Profile readProfile(ResultSet row, int index) throws SQLException {
        Integer levelId = row.getObject("level_id", Integer.class);
        Level level = levelId == null ? null : new Level(levelId, row.getString("level_code"));
        return new Profile(row.getString("id"), row.getString("display_name"), level);
    }

    private static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static String loadQuery(String name) {
        var resource = new ClassPathResource("db/queries/auth/" + name + ".sql");
        try {
            return resource.getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot load " + resource.getDescription(), exception);
        }
    }

    record Profile(String id, String displayName, Level level) { }

    record Level(int id, String code) { }

    private record Credentials(Profile profile, String passwordHash) { }
}
