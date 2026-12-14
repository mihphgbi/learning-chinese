package com.learningchinese.service.user;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import javax.crypto.spec.SecretKeySpec;

import com.learningchinese.dto.user.AccessTokenResponse;
import com.learningchinese.exception.AuthErrorCode;
import com.learningchinese.exception.AuthException;
import com.learningchinese.model.user.UserProfile;
import com.learningchinese.repository.user.UserRefreshTokenRepository;
import com.learningchinese.repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

@Service
public class TokenService {

    private static final String ISSUER = "learning-chinese-learner";
    private static final String AUDIENCE = "learning-chinese-api";
    private static final Pattern REFRESH_FORMAT = Pattern.compile("[A-Za-z0-9_-]{43}");

    private final SecureRandom random = new SecureRandom();
    private final UserRefreshTokenRepository refreshTokens;
    private final UserRepository users;
    private final JwtIssuerValidator issuerValidator = new JwtIssuerValidator(ISSUER);
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final Duration accessLifetime;
    private final Duration refreshLifetime;

    TokenService(UserRefreshTokenRepository refreshTokens, UserRepository users,
            @Value("${app.auth.signing-key}") String configuredKey,
            @Value("${app.auth.access-token-ttl}") Duration accessLifetime,
            @Value("${app.auth.refresh-token-ttl}") Duration refreshLifetime) {
        if (accessLifetime.compareTo(Duration.ofSeconds(1)) < 0
                || refreshLifetime.compareTo(Duration.ofSeconds(1)) < 0) {
            throw new IllegalArgumentException("Token lifetimes must be at least one second");
        }
        this.refreshTokens = refreshTokens;
        this.users = users;
        this.accessLifetime = accessLifetime;
        this.refreshLifetime = refreshLifetime;

        byte[] keyBytes;
        if (configuredKey.isBlank()) {
            keyBytes = randomBytes();
        } else {
            if (configuredKey.length() != 64) {
                throw new IllegalArgumentException("AUTH_SIGNING_KEY must contain 64 hexadecimal characters");
            }
            keyBytes = HexFormat.of().parseHex(configuredKey);
        }
        var key = new SecretKeySpec(keyBytes, "HmacSHA256");
        encoder = NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
        var jwtDecoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        jwtDecoder.setJwtValidator(this::validateAccessClaims);
        decoder = jwtDecoder;
    }

    public JwtDecoder decoder() {
        return decoder;
    }

    AccessTokenResponse issue(UserProfile user) {
        Instant now = Instant.now().truncatedTo(ChronoUnit.SECONDS);
        Instant refreshExpiresAt = now.plus(refreshLifetime);
        String refreshToken = newRefreshToken();
        var response = tokenPair(user, refreshToken, now, refreshExpiresAt);
        refreshTokens.insert(UUID.randomUUID().toString(), user.id(), hash(refreshToken), refreshExpiresAt);
        return response;
    }

    AccessTokenResponse refresh(String refreshToken) {
        if (!REFRESH_FORMAT.matcher(refreshToken).matches()) {
            throw invalidRefresh();
        }
        Instant now = Instant.now();
        String oldHash = hash(refreshToken);
        var current = refreshTokens.findActive(oldHash, now).orElseThrow(TokenService::invalidRefresh);
        var user = users.findProfile(current.userId()).orElseThrow(TokenService::invalidRefresh);
        String replacement = newRefreshToken();
        var response = tokenPair(user, replacement, now, current.expiresAt());

        // Đổi hash có điều kiện để mỗi refresh token chỉ cấp được một cặp token mới.
        if (!refreshTokens.rotate(oldHash, hash(replacement), Instant.now())) {
            throw invalidRefresh();
        }
        return response;
    }

    void revoke(String refreshToken) {
        if (REFRESH_FORMAT.matcher(refreshToken).matches()) {
            refreshTokens.delete(hash(refreshToken));
        }
    }

    @Scheduled(fixedDelayString = "PT1H")
    void deleteExpiredRefreshTokens() {
        refreshTokens.deleteExpired(Instant.now());
    }

    private AccessTokenResponse tokenPair(UserProfile user, String refreshToken, Instant now, Instant refreshExpiresAt) {
        Instant accessExpiresAt = now.plus(accessLifetime);
        var claims = JwtClaimsSet.builder()
                .issuer(ISSUER).audience(List.of(AUDIENCE)).subject(user.id()).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(accessExpiresAt.isBefore(refreshExpiresAt) ? accessExpiresAt : refreshExpiresAt)
                .build();
        String accessToken = encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
        return new AccessTokenResponse(accessToken, refreshToken, "Bearer", user);
    }

    private OAuth2TokenValidatorResult validateAccessClaims(Jwt jwt) {
        var issuerCheck = issuerValidator.validate(jwt);
        if (issuerCheck.hasErrors()) {
            return issuerCheck;
        }
        Instant now = Instant.now();
        if (jwt.getAudience() == null || !jwt.getAudience().contains(AUDIENCE)
                || jwt.getSubject() == null || jwt.getSubject().isBlank()
                || jwt.getIssuedAt() == null || jwt.getIssuedAt().isAfter(now)
                || jwt.getExpiresAt() == null
                || (jwt.getNotBefore() != null && jwt.getNotBefore().isAfter(now))) {
            return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        }
        if (!jwt.getExpiresAt().isAfter(now)) {
            return OAuth2TokenValidatorResult.failure(new OAuth2Error(AuthErrorCode.ACCESS_TOKEN_EXPIRED.name()));
        }
        return OAuth2TokenValidatorResult.success();
    }

    private String newRefreshToken() {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes());
    }

    private byte[] randomBytes() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return bytes;
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static AuthException invalidRefresh() {
        return new AuthException(AuthErrorCode.REFRESH_TOKEN_INVALID);
    }
}
