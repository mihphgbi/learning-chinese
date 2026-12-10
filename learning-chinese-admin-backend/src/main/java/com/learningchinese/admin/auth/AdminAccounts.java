package com.learningchinese.admin.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class AdminAccounts {

    private final JdbcClient jdbc;
    private final String findAccount;
    private final String insertAccount;

    AdminAccounts(JdbcClient jdbc,
            @Value("classpath:db/queries/admin/find-account.sql") Resource findAccount,
            @Value("classpath:db/queries/admin/insert-account.sql") Resource insertAccount) throws IOException {
        this.jdbc = jdbc;
        this.findAccount = findAccount.getContentAsString(StandardCharsets.UTF_8);
        this.insertAccount = insertAccount.getContentAsString(StandardCharsets.UTF_8);
    }

    private static String normalizeUsername(String username) {
        return username.strip().toLowerCase(Locale.ROOT);
    }

    Optional<Account> findByUsername(String username) {
        return jdbc.sql(findAccount).param(normalizeUsername(username))
                .query((row, index) -> new Account(row.getString("id"), row.getString("username"),
                        row.getString("display_name"), row.getString("password_hash")))
                .optional();
    }

    Account create(String username, String displayName, String passwordHash) {
        var account = new Account(UUID.randomUUID().toString(), normalizeUsername(username), displayName, passwordHash);
        jdbc.sql(insertAccount).params(account.id(), account.username(), account.displayName(), account.passwordHash()).update();
        return account;
    }

    record Account(String id, String username, String displayName, String passwordHash) { }
}
