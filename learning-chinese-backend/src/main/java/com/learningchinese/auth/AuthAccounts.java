package com.learningchinese.auth;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.sql.Types;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class AuthAccounts {

    private static final String INSERT_USER = loadQuery("insert-user");
    private static final String INSERT_CREDENTIALS = loadQuery("insert-password-credentials");
    private static final String FIND_CREDENTIALS = loadQuery("find-password-credentials");
    private static final String FIND_PROFILE = loadQuery("find-profile");
    private static final String INSERT_OAUTH_IDENTITY = loadQuery("insert-oauth-identity");
    private static final String FIND_OAUTH_PROFILE = loadQuery("find-oauth-profile");

    private final JdbcClient jdbc;
    private final TransactionTemplate transactions;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    AuthAccounts(JdbcClient jdbc, TransactionTemplate transactions, PasswordEncoder passwords) {
        this.jdbc = jdbc;
        this.transactions = transactions;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    Profile register(String displayName, String email, String password) {
        String hash = passwords.encode(password);
        return transactions.execute(status -> {
            Profile user = createUser(displayName.strip());
            jdbc.sql(INSERT_CREDENTIALS)
                    .params(user.id(), normalizeEmail(email), hash)
                    .update();
            return user;
        });
    }

    Optional<Profile> authenticate(String email, String password) {
        var credentials = jdbc.sql(FIND_CREDENTIALS)
                .param(normalizeEmail(email))
                .query((row, index) -> new Credentials(
                        new Profile(row.getString("id"), row.getString("display_name")),
                        row.getString("password_hash")))
                .optional();
        String hash = credentials.map(Credentials::passwordHash).orElse(dummyHash);
        return passwords.matches(password, hash) ? credentials.map(Credentials::profile) : Optional.empty();
    }

    Optional<Profile> findProfile(String id) {
        return jdbc.sql(FIND_PROFILE)
                .param(id)
                .query((row, index) -> new Profile(row.getString("id"), row.getString("display_name")))
                .optional();
    }

    Profile socialSignIn(String provider, String subject, String name, String email) {
        try {
            return transactions.execute(status -> findSocialProfile(provider, subject).orElseGet(() -> {
                Profile user = createUser(name);
                jdbc.sql(INSERT_OAUTH_IDENTITY)
                        .param("provider", provider)
                        .param("subject", subject)
                        .param("userId", user.id())
                        .param("email", email, Types.VARCHAR)
                        .update();
                return user;
            }));
        } catch (DuplicateKeyException exception) {
            // Another callback may have created this identity while our transaction was running.
            return findSocialProfile(provider, subject).orElseThrow(() -> exception);
        }
    }

    private Optional<Profile> findSocialProfile(String provider, String subject) {
        return jdbc.sql(FIND_OAUTH_PROFILE)
                .params(provider, subject)
                .query((row, index) -> new Profile(row.getString("id"), row.getString("display_name")))
                .optional();
    }

    private Profile createUser(String name) {
        var user = new Profile(UUID.randomUUID().toString(), name);
        jdbc.sql(INSERT_USER)
                .params(user.id(), user.displayName())
                .update();
        return user;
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

    record Profile(String id, String displayName) { }

    private record Credentials(Profile profile, String passwordHash) { }
}
