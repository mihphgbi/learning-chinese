package com.learningchinese.admin.controller.auth;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import com.learningchinese.admin.dto.auth.CreateAccountRequest;
import com.learningchinese.admin.repository.auth.AdminAccountRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "ADMIN_SETUP_TOKEN=" + AdminAccountsTests.SETUP_TOKEN)
@Import(AdminAccountsTests.FailingController.class)
@ExtendWith(OutputCaptureExtension.class)
class AdminAccountsTests {

    static final String SETUP_TOKEN = "setup-token-for-admin-test-only-12345";

    @LocalServerPort int port;
    @Autowired AdminProvisioningController provisioning;
    @Autowired AdminAccountRepository adminAccountRepository;
    @Autowired UserDetailsService userDetailsService;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired JdbcClient jdbc;

    @Test
    void returnsThePublicMessageAndLogsBothKindsOfServerError(CapturedOutput output) throws Exception {
        var objectMapper = new ObjectMapper();
        var expected = objectMapper.readTree("""
                {"message":"Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau."}
                """);
        try (var client = HttpClient.newHttpClient()) {
            for (String error : new String[]{"unexpected", "status"}) {
                var response = client.send(provisionRequest("?testError=" + error)
                        .POST(HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString());
                assertEquals(500, response.statusCode(), response.body());
                assertEquals(expected, objectMapper.readTree(response.body()));
            }
        }
        assertTrue(output.getAll().contains("HTTP 500 for /api/admin/accounts"));
        assertTrue(output.getAll().contains("java.lang.IllegalStateException: unexpected admin failure"));
        assertTrue(output.getAll().contains("explicit admin failure"));
    }

    @Test
    void preservesTheProvisioningValidationMessageAndReturnsJsonForConflicts() throws Exception {
        var objectMapper = new ObjectMapper();
        try (var client = HttpClient.newHttpClient()) {
            var invalid = provision(client, "{}");
            assertEquals(400, invalid.statusCode(), invalid.body());
            assertEquals("Kiểm tra định dạng JSON, tên đăng nhập và độ dài mật khẩu.",
                    objectMapper.readTree(invalid.body()).get("message").asString());

            String account = """
                    {"username":"http-admin","password":"test-admin-password"}
                    """;
            var created = provision(client, account);
            assertEquals(201, created.statusCode(), created.body());

            var duplicate = provision(client, account);
            assertEquals(409, duplicate.statusCode(), duplicate.body());
            assertEquals("Tên đăng nhập đã được sử dụng.",
                    objectMapper.readTree(duplicate.body()).get("message").asString());
        }
    }

    @Test
    void provisioningWritesOnlyAnAdminAndKeepsTheExistingPasswordOnConflict() {
        var profile = provisioning.create(new CreateAccountRequest("TEST-ADMIN", "first-test-password", null));
        var account = adminAccountRepository.findByUsername("test-admin").orElseThrow();
        assertEquals("test-admin", profile.username());
        assertNotEquals("first-test-password", account.passwordHash());
        assertTrue(passwordEncoder.matches("first-test-password", account.passwordHash()));
        assertEquals(0, jdbc.sql("SELECT COUNT(*) FROM app_users WHERE id = ?")
                .param(account.id()).query(Integer.class).single());

        var conflict = assertThrows(ResponseStatusException.class, () -> provisioning.create(
                new CreateAccountRequest("test-admin", "second-test-password", null)));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());
        assertEquals(account, adminAccountRepository.findByUsername(account.username()).orElseThrow());
    }

    @Test
    void learnerCredentialsDoNotGrantAdminAccess() {
        var email = "learner@example.test";
        jdbc.sql("""
                INSERT INTO app_users (id, display_name, provider, provider_subject, email, password_hash)
                VALUES ('e98cee15-849c-4377-a481-8fc6ee4d8a0c', 'Learner', 'system', ?, ?, ?)
                """).params(email, email, passwordEncoder.encode("learner-test-password")).update();

        assertThrows(UsernameNotFoundException.class, () -> userDetailsService.loadUserByUsername(email));
    }

    private HttpResponse<String> provision(HttpClient client, String body) throws Exception {
        return client.send(provisionRequest("")
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest.Builder provisionRequest(String query) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/admin/accounts" + query))
                .header("X-Admin-Setup-Token", SETUP_TOKEN)
                .header("Accept", "application/json");
    }

    @TestComponent
    @RestController
    static class FailingController {
        @PostMapping(path = "/api/admin/accounts", params = "testError")
        void fail(@RequestParam("testError") String error) {
            if (error.equals("status")) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "explicit admin failure");
            }
            throw new IllegalStateException("unexpected admin failure");
        }
    }
}
