package com.learningchinese.controller.user;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import com.learningchinese.exception.AuthErrorCode;
import org.junit.jupiter.api.Test;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class UserControllerTests {

    @LocalServerPort
    private int port;

    @Test
    void registeringTheSameEmailWithDifferentCaseReturnsConflict() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        String payload = """
                {"displayName":"Test learner","email":"%s","password":"learner-password"}
                """;
        try (var client = HttpClient.newHttpClient()) {
            var registration = client.send(postJson("/register", payload.formatted(email)).build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(201, registration.statusCode(), registration.body());

            var duplicate = client.send(postJson("/register", payload.formatted(email.toUpperCase(Locale.ROOT))).build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(409, duplicate.statusCode(), duplicate.body());
            assertEquals(Map.of("message", "Không thể xử lý yêu cầu."),
                    JsonParserFactory.getJsonParser().parseMap(duplicate.body()));
        }
    }

    @Test
    void registrationCreatesAnAccountAndOnlyLoginIssuesABearerToken() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        try (var client = HttpClient.newHttpClient()) {
            var registration = client.send(postJson("/register", """
                    {"displayName":"Test learner","email":"%s","password":"learner-password"}
                    """.formatted(email)).build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(201, registration.statusCode(), registration.body());
            assertTrue(registration.body().isEmpty());
            assertTrue(registration.headers().allValues("Set-Cookie").isEmpty());
            var anonymous = request("/me").GET().build();
            assertEquals(401, client.send(anonymous, HttpResponse.BodyHandlers.discarding()).statusCode());

            var login = client.send(postJson("/login", """
                    {"email":"%s","password":"learner-password"}
                    """.formatted(email)).build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(200, login.statusCode(), login.body());
            assertTrue(login.headers().allValues("Set-Cookie").isEmpty());
            var token = JsonParserFactory.getJsonParser().parseMap(login.body());
            assertEquals("Bearer", token.get("tokenType"));
            assertTrue(((String) token.get("refreshToken")).matches("[A-Za-z0-9_-]{43}"));
            assertEquals(3, ((String) token.get("accessToken")).split("\\.").length);

            String authorization = "Bearer " + token.get("accessToken");
            var me = request("/me").header("Authorization", authorization).GET().build();
            assertEquals(200, client.send(me, HttpResponse.BodyHandlers.discarding()).statusCode());

            assertTrue(!token.containsKey("sessionId"));
            var body = HttpResponse.BodyHandlers.ofString();
            var withRefreshToken = request("/me").header("Authorization", "Bearer " + token.get("refreshToken")).build();
            assertCode(client.send(withRefreshToken, body), 401, AuthErrorCode.ACCESS_TOKEN_INVALID);
            var withCookie = request("/me").header("Cookie", "LC_SESSION=" + token.get("accessToken")).build();
            assertCode(client.send(withCookie, body), 401, AuthErrorCode.AUTHENTICATION_REQUIRED);
        }
    }

    @Test
    void rotatesRefreshTokenOnceAndRevokesOnlyRefreshOnLogout() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        try (var client = HttpClient.newHttpClient()) {
            var body = HttpResponse.BodyHandlers.ofString();
            assertEquals(201, client.send(postJson("/register", """
                    {"displayName":"Test learner","email":"%s","password":"learner-password"}
                    """.formatted(email)).build(), body).statusCode());
            var incorrect = client.send(postJson("/login", """
                    {"email":"%s","password":"incorrect-password"}
                    """.formatted(email)).build(), body);
            assertCode(incorrect, 401, AuthErrorCode.INVALID_CREDENTIALS);

            var login = client.send(postJson("/login", """
                    {"email":"%s","password":"learner-password"}
                    """.formatted(email)).build(), body);
            assertEquals(200, login.statusCode(), login.body());
            String refreshToken = (String) json(login).get("refreshToken");
            var refresh = postJson("/refresh", refreshBody(refreshToken)).build();
            var headerOnly = request("/refresh").header("Authorization", "Bearer " + refreshToken)
                    .POST(HttpRequest.BodyPublishers.noBody()).build();
            assertEquals(415, client.send(headerOnly, body).statusCode());
            var accessInBody = postJson("/refresh", refreshBody((String) json(login).get("accessToken"))).build();
            assertEquals(400, client.send(accessInBody, body).statusCode());

            var first = client.sendAsync(refresh, body);
            var concurrent = client.sendAsync(refresh, body);
            var responses = java.util.List.of(first.join(), concurrent.join());
            var renewed = responses.stream().filter(response -> response.statusCode() == 200).findFirst().orElseThrow();
            var rejected = responses.stream().filter(response -> response.statusCode() == 401).findFirst().orElseThrow();
            assertCode(rejected, 401, AuthErrorCode.REFRESH_TOKEN_INVALID);
            assertTrue(renewed.headers().allValues("Set-Cookie").isEmpty());
            String rotated = (String) json(renewed).get("refreshToken");
            assertTrue(!refreshToken.equals(rotated));
            assertTrue(!json(login).get("accessToken").equals(json(renewed).get("accessToken")));

            var me = request("/me").header("Authorization", "Bearer " + json(renewed).get("accessToken")).GET().build();
            assertEquals(200, client.send(me, body).statusCode());
            var logout = postJson("/logout", refreshBody(rotated)).build();
            var loggedOut = client.send(logout, body);
            assertEquals(204, loggedOut.statusCode());
            assertTrue(loggedOut.headers().allValues("Set-Cookie").isEmpty());
            assertEquals(200, client.send(me, body).statusCode());
            assertCode(client.send(postJson("/refresh", refreshBody(rotated)).build(), body),
                    401, AuthErrorCode.REFRESH_TOKEN_INVALID);
        }
    }

    private static String refreshBody(String token) {
        return """
                {"refreshToken":"%s"}
                """.formatted(token);
    }

    private static Map<String, Object> json(HttpResponse<String> response) {
        return JsonParserFactory.getJsonParser().parseMap(response.body());
    }

    private static void assertCode(HttpResponse<String> response, int status, AuthErrorCode code) {
        assertEquals(status, response.statusCode(), response.body());
        assertEquals(code.name(), json(response).get("code"));
    }

    private HttpRequest.Builder postJson(String path, String json) {
        return request(path).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json));
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/users" + path))
                .timeout(Duration.ofSeconds(5));
    }

}
