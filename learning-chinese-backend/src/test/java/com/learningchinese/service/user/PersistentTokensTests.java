package com.learningchinese.service.user;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Map;

import javax.crypto.spec.SecretKeySpec;

import com.learningchinese.LearningChineseApplication;
import com.learningchinese.exception.AuthErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PersistentTokensTests {

    @TempDir
    Path databaseDirectory;

    @Test
    void keepsTokensAcrossBackendRestartsAndClassifiesExpiredJwt() throws Exception {
        String database = databaseDirectory.resolve("sessions").toAbsolutePath().toString().replace('\\', '/');
        String databaseUrl = "jdbc:h2:file:" + database + ";MODE=MySQL";
        new ResourceDatabasePopulator(new ClassPathResource("db/schema.sql"), new ClassPathResource("db/seed.sql"))
                .execute(new DriverManagerDataSource(databaseUrl, "sa", ""));

        try (var client = HttpClient.newHttpClient()) {
            String userId;
            String accessToken;
            String refreshToken;
            try (var app = startBackend(databaseUrl)) {
                var registered = client.send(request(app, "/register")
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString("""
                        {"displayName":"Minh Anh","email":"minh@example.com","password":"TiengTrung2026!"}
                        """)).build(), HttpResponse.BodyHandlers.ofString());
                assertEquals(201, registered.statusCode(), registered.body());
                assertTrue(registered.headers().allValues("set-cookie").isEmpty());
                var login = client.send(request(app, "/login")
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString("""
                        {"email":"minh@example.com","password":"TiengTrung2026!"}
                        """)).build(), HttpResponse.BodyHandlers.ofString());
                assertEquals(200, login.statusCode(), login.body());
                var signedIn = json(login);
                userId = (String) ((Map<?, ?>) signedIn.get("profile")).get("id");
                accessToken = (String) signedIn.get("accessToken");
                refreshToken = (String) signedIn.get("refreshToken");
            }

            try (var app = startBackend(databaseUrl)) {
                var body = HttpResponse.BodyHandlers.ofString();
                var me = request(app, "/me").header("Authorization", "Bearer " + accessToken).GET().build();
                var profile = client.send(me, body);
                assertEquals(200, profile.statusCode(), profile.body());
                assertEquals(userId, json(profile).get("id"));

                var jwt = app.getBean(TokenService.class).decoder().decode(accessToken);
                byte[] signingBytes = new byte[32];
                Arrays.fill(signingBytes, (byte) 0x42);
                var key = new SecretKeySpec(signingBytes, "HmacSHA256");
                var encoder = NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
                var claims = JwtClaimsSet.builder().issuer(jwt.getClaimAsString("iss")).audience(jwt.getAudience())
                        .subject(jwt.getSubject()).issuedAt(Instant.now().minusSeconds(120))
                        .expiresAt(Instant.now().minusSeconds(60)).build();
                String expired = encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
                var expiredResponse = client.send(request(app, "/me").header("Authorization", "Bearer " + expired)
                        .GET().build(), body);
                assertEquals(401, expiredResponse.statusCode());
                assertEquals(AuthErrorCode.ACCESS_TOKEN_EXPIRED.name(), json(expiredResponse).get("code"));

                var renewed = client.send(refresh(app, "/refresh", refreshToken), body);
                assertEquals(200, renewed.statusCode(), renewed.body());
                String rotated = (String) json(renewed).get("refreshToken");
                var logout = refresh(app, "/logout", rotated);
                assertEquals(204, client.send(logout, body).statusCode());
                assertEquals(200, client.send(me, body).statusCode());
                assertEquals(401, client.send(refresh(app, "/refresh", rotated), body).statusCode());
            }
        }
    }

    private ConfigurableApplicationContext startBackend(String databaseUrl) {
        return new SpringApplicationBuilder(LearningChineseApplication.class).run(
                "--spring.profiles.active=test", "--server.address=127.0.0.1", "--server.port=0",
                "--spring.datasource.url=" + databaseUrl, "--spring.sql.init.mode=never",
                "--spring.datasource.username=sa", "--spring.datasource.password=",
                "--app.auth.signing-key=" + "42".repeat(32), "--app.auth.access-token-ttl=15m");
    }

    private static HttpRequest refresh(ConfigurableApplicationContext app, String path, String token) {
        return request(app, path).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"refreshToken":"%s"}
                        """.formatted(token))).build();
    }

    private static HttpRequest.Builder request(ConfigurableApplicationContext app, String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + backendPort(app) + "/api/users" + path))
                .timeout(Duration.ofSeconds(5));
    }

    private static int backendPort(ConfigurableApplicationContext app) {
        return app.getEnvironment().getRequiredProperty("local.server.port", Integer.class);
    }

    private static Map<String, Object> json(HttpResponse<String> response) {
        return JsonParserFactory.getJsonParser().parseMap(response.body());
    }
}
