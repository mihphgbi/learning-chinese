package com.learningchinese.auth;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Map;

import com.learningchinese.LearningChineseApplication;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.session.Session;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PersistentSessionsTests {

    @TempDir
    Path databaseDirectory;

    @Test
    void keepsTheSessionAcrossBackendRestartsAndRevokesItOnLogout() throws Exception {
        var cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        try (var client = HttpClient.newBuilder().cookieHandler(cookies).build()) {
            String userId;
            String signedInCookie;
            try (var app = startBackend()) {
                var registered = post(client, app, "/register", """
                        {"displayName":"Minh Anh","email":"minh@example.com","password":"TiengTrung2026!"}
                        """);
                assertEquals(201, registered.statusCode());
                userId = (String) json(registered).get("id");
                signedInCookie = registered.headers().allValues("set-cookie").stream()
                        .filter(cookie -> cookie.startsWith("LC_SESSION="))
                        .findFirst().orElseThrow().split(";", 2)[0];

                var sessions = app.getBean(JdbcIndexedSessionRepository.class);
                Session stored = sessions.findByPrincipalName(userId).values().iterator().next();
                assertEquals(Duration.ofSeconds(-1), stored.getMaxInactiveInterval());
                sessions.cleanUpExpiredSessions();
            }

            try (var app = startBackend()) {
                var profile = client.send(request(app, "/me").GET().build(), HttpResponse.BodyHandlers.ofString());
                assertEquals(200, profile.statusCode());
                assertEquals(userId, json(profile).get("id"));

                assertEquals(204, post(client, app, "/logout", "").statusCode());
                assertTrue(app.getBean(JdbcIndexedSessionRepository.class).findByPrincipalName(userId).isEmpty());
                try (var replay = HttpClient.newHttpClient()) {
                    var oldSession = replay.send(request(app, "/me").header("Cookie", signedInCookie).GET().build(),
                            HttpResponse.BodyHandlers.discarding());
                    assertEquals(401, oldSession.statusCode());
                }
            }
        }
    }

    private ConfigurableApplicationContext startBackend() {
        String database = databaseDirectory.resolve("sessions").toAbsolutePath().toString().replace('\\', '/');
        return new SpringApplicationBuilder(LearningChineseApplication.class).run(
                "--spring.profiles.active=test", "--server.address=127.0.0.1", "--server.port=0",
                "--spring.datasource.url=jdbc:h2:file:" + database + ";MODE=MySQL",
                "--spring.datasource.username=sa", "--spring.datasource.password=",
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
