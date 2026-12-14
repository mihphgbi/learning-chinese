package com.learningchinese.admin.security.auth;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Component;

@Component
class AdminTokens {

    private static final String ISSUER = "learning-chinese-admin";
    private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(30);

    private final JwtEncoder jwtEncoder;
    private final JwtDecoder jwtDecoder;

    AdminTokens(@Value("${ADMIN_AUTH_SIGNING_KEY:}") String configuredKey) {
        SecretKey key = signingKey(configuredKey);
        this.jwtEncoder = NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
        var nimbusJwtDecoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        // Kiểm tra issuer dành riêng cho admin và áp dụng hạn JWT với clock skew bằng 0.
        nimbusJwtDecoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(Duration.ZERO), new JwtIssuerValidator(ISSUER)));
        this.jwtDecoder = nimbusJwtDecoder;
    }

    JwtDecoder decoder() {
        return jwtDecoder;
    }

    AccessToken issue(String username) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(ISSUER).subject(username)
                .issuedAt(now).expiresAt(now.plus(TOKEN_LIFETIME)).build();
        var token = jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
        return new AccessToken(token, "Bearer", TOKEN_LIFETIME.toSeconds());
    }

    record AccessToken(String accessToken, String tokenType, long expiresIn) { }

    private static SecretKey signingKey(String configuredKey) {
        byte[] key = new byte[32];
        if (configuredKey.isBlank()) {
            new SecureRandom().nextBytes(key);
        } else {
            if (!configuredKey.matches("[0-9a-fA-F]{64}")) {
                throw new IllegalArgumentException("ADMIN_AUTH_SIGNING_KEY must contain 64 hexadecimal characters");
            }
            key = HexFormat.of().parseHex(configuredKey);
        }
        return new SecretKeySpec(key, "HmacSHA256");
    }
}
