package com.learningchinese.admin.repository.auth;

import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import com.learningchinese.admin.config.SqlQueries;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AdminAccountRepository {

    private final JdbcClient jdbc;

    AdminAccountRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    private static String normalizeUsername(String username) {
        return username.strip().toLowerCase(Locale.ROOT);
    }

    public Optional<Account> findByUsername(String username) {
        return jdbc.sql(SqlQueries.readSql("admin/find-account.sql"))
                .param(normalizeUsername(username))
                .query((row, index) -> new Account(row.getString("id"), row.getString("username"),
                        row.getString("display_name"), row.getString("password_hash")))
                .optional();
    }

    public Account create(String username, String displayName, String passwordHash) {
        var account = new Account(UUID.randomUUID().toString(), normalizeUsername(username), displayName, passwordHash);
        jdbc.sql(SqlQueries.readSql("admin/insert-account.sql"))
                .params(account.id(), account.username(), account.displayName(), account.passwordHash())
                .update();
        return account;
    }

    public record Account(String id, String username, String displayName, String passwordHash) { }
}
