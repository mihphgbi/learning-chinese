package com.learningchinese.auth;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import com.learningchinese.LearningChineseApplication;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.session.Session;
import org.springframework.session.data.redis.RedisIndexedSessionRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

@EnabledIfEnvironmentVariable(named = "TEST_REDIS_URL", matches = ".+")
class PersistentSessionsTests {

    @TempDir
    Path databaseDirectory;

    @Test
    void keepsTheSessionAcrossBackendRestartsAndRevokesItOnLogout() throws Exception {
        String database = databaseDirectory.resolve("sessions").toAbsolutePath().toString().replace('\\', '/');
        String databaseUrl = "jdbc:h2:file:" + database + ";MODE=MySQL";
        new ResourceDatabasePopulator(new ClassPathResource("db/schema.sql"), new ClassPathResource("db/seed.sql"))
                .execute(new DriverManagerDataSource(databaseUrl, "sa", ""));

        var cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        String namespace = "learning-chinese:test:" + UUID.randomUUID();
        try (var client = HttpClient.newBuilder().cookieHandler(cookies).build()) {
            String userId;
            String sessionId;
            String signedInCookie;
            try (var app = startBackend(databaseUrl, namespace)) {
                var registered = post(client, app, "/register", """
                        {"displayName":"Minh Anh","email":"minh@example.com","password":"TiengTrung2026!"}
                        """);
                assertEquals(201, registered.statusCode(), registered.body());
                userId = (String) json(registered).get("id");
                signedInCookie = registered.headers().allValues("set-cookie").stream()
                        .filter(cookie -> cookie.startsWith("LC_SESSION="))
                        .findFirst().orElseThrow().split(";", 2)[0];
                sessionId = new String(Base64.getDecoder().decode(signedInCookie.substring("LC_SESSION=".length())),
                        StandardCharsets.UTF_8);

                Session stored = app.getBean(RedisIndexedSessionRepository.class).findById(sessionId);
                assertNotNull(stored);
                assertEquals(Duration.ofSeconds(-1), stored.getMaxInactiveInterval());
            }

            try (var app = startBackend(databaseUrl, namespace)) {
                var sessions = app.getBean(RedisIndexedSessionRepository.class);
                try {
                    var profile = client.send(request(app, "/me").GET().build(), HttpResponse.BodyHandlers.ofString());
                    assertEquals(200, profile.statusCode(), profile.body());
                    assertEquals(userId, json(profile).get("id"));

                    assertEquals(204, post(client, app, "/logout", "").statusCode());
                    assertNull(sessions.findById(sessionId));
                    try (var replay = HttpClient.newHttpClient()) {
                        var oldSession = replay.send(request(app, "/me").header("Cookie", signedInCookie).GET().build(),
                                HttpResponse.BodyHandlers.discarding());
                        assertEquals(401, oldSession.statusCode());
                    }
                } finally {
                    sessions.deleteById(sessionId);
                }
            }
        }
    }

    private ConfigurableApplicationContext startBackend(String databaseUrl, String namespace) {
        return new SpringApplicationBuilder(LearningChineseApplication.class).run(
                "--spring.profiles.active=redis-integration", "--server.address=127.0.0.1", "--server.port=0",
                "--spring.datasource.url=" + databaseUrl, "--spring.sql.init.mode=never",
                "--spring.datasource.username=sa", "--spring.datasource.password=",
                "--spring.data.redis.url=" + System.getenv("TEST_REDIS_URL"),
                "--spring.session.data.redis.namespace=" + namespace,
                "--server.servlet.session.cookie.secure=false", "--server.servlet.session.cookie.same-site=lax",
                "--GOOGLE_CLIENT_ID=", "--GOOGLE_CLIENT_SECRET=",
                "--FACEBOOK_CLIENT_ID=", "--FACEBOOK_CLIENT_SECRET=",
                "--APPLE_CLIENT_ID=", "--APPLE_CLIENT_SECRET=");
    }

    private static HttpResponse<String> post(HttpClient client, ConfigurableApplicationContext app,
            String path, String body) throws Exception {
        var csrf = client.send(request(app, "/csrf").GET().build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(200, csrf.statusCode());
        var token = json(csrf);
        return client.send(request(app, path)
                        .header((String) token.get("headerName"), (String) token.get("token"))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private static HttpRequest.Builder request(ConfigurableApplicationContext app, String path) {
        int port = app.getEnvironment().getRequiredProperty("local.server.port", Integer.class);
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/auth" + path))
                .timeout(Duration.ofSeconds(5));
    }

    private static Map<String, Object> json(HttpResponse<String> response) {
        return JsonParserFactory.getJsonParser().parseMap(response.body());
    }
}
