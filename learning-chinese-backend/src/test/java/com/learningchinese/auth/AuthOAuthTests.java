package com.learningchinese.auth;

import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.origin=https://learning-chinese.example",
        "server.servlet.session.cookie.secure=true",
        "server.servlet.session.cookie.same-site=none",
        "GOOGLE_CLIENT_ID=test-google-id", "GOOGLE_CLIENT_SECRET=test-google-secret",
        "FACEBOOK_CLIENT_ID=test-facebook-id", "FACEBOOK_CLIENT_SECRET=test-facebook-secret",
        "APPLE_CLIENT_ID=test-apple-id", "APPLE_CLIENT_SECRET=test-apple-secret"
})
@ActiveProfiles("test")
class AuthOAuthTests {

    @LocalServerPort
    private int port;

    @Autowired
    private AuthAccounts accounts;

    @Test
    void startsAllProvidersAndRejectsAnAppleCallbackWithTheWrongState() throws Exception {
        try (var client = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build()) {
            for (var provider : Map.of("google", "accounts.google.com", "facebook", "www.facebook.com",
                    "apple", "appleid.apple.com").entrySet()) {
                var start = client.send(request("/api/auth/oauth2/" + provider.getKey()).GET().build(),
                        HttpResponse.BodyHandlers.discarding());
                assertEquals(302, start.statusCode());

                URI authorization = URI.create(start.headers().firstValue("location").orElseThrow());
                assertEquals(provider.getValue(), authorization.getHost());
                Map<String, String> query = Stream.of(authorization.getRawQuery().split("&"))
                        .map(pair -> pair.split("=", 2))
                        .collect(Collectors.toMap(pair -> pair[0],
                                pair -> URLDecoder.decode(pair[1], StandardCharsets.UTF_8)));
                assertEquals("https://learning-chinese.example/api/auth/callback/" + provider.getKey(),
                        query.get("redirect_uri"));
                assertTrue(query.get("state").length() >= 32);

                if ("apple".equals(provider.getKey())) {
                    assertEquals("form_post", query.get("response_mode"));
                    assertTrue(query.get("nonce").length() >= 32);
                    String cookie = start.headers().firstValue("set-cookie").orElseThrow();
                    assertTrue(cookie.contains("SameSite=None"));
                    assertTrue(cookie.contains("Secure"));

                    var callback = client.send(request("/api/auth/callback/apple")
                                    .header("Cookie", cookie.split(";", 2)[0])
                                    .header("Content-Type", "application/x-www-form-urlencoded")
                                    .POST(HttpRequest.BodyPublishers.ofString("code=unused&state=wrong"))
                                    .build(), HttpResponse.BodyHandlers.discarding());
                    assertEquals(303, callback.statusCode());
                    assertEquals("https://learning-chinese.example/login?error=oauth",
                            callback.headers().firstValue("location").orElseThrow());
                }
            }
        }
    }

    @Test
    void reusesTheSameSocialIdentityAndKeepsOtherAccountsWithTheSameEmailSeparate() {
        String subject = UUID.randomUUID().toString();
        String email = subject + "@example.com";
        var local = accounts.register("Local learner", email, "Some test password");
        var google = accounts.socialSignIn("google", subject, "Google learner", email);

        assertEquals(google, accounts.socialSignIn("google", subject, "New provider name", null));
        assertNotEquals(local.id(), google.id());
        assertNotEquals(google.id(), accounts.socialSignIn("facebook", subject, "Facebook learner", null).id());
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .timeout(Duration.ofSeconds(5));
    }
}
