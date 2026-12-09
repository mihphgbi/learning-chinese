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

    static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    Optional<Account> findByEmail(String email) {
        return jdbc.sql(findAccount).param(normalizeEmail(email))
                .query((row, index) -> new Account(row.getString("id"), row.getString("email"),
                        row.getString("display_name"), row.getString("password_hash")))
                .optional();
    }

    void create(String email, String passwordHash) {
        jdbc.sql(insertAccount).params(UUID.randomUUID().toString(), normalizeEmail(email),
                "Quản trị viên", passwordHash).update();
    }

    record Account(String id, String email, String displayName, String passwordHash) { }
}
