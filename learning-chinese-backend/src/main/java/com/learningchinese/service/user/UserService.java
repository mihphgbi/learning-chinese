package com.learningchinese.service.user;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import com.learningchinese.dto.user.AccessTokenResponse;
import com.learningchinese.dto.user.LoginRequest;
import com.learningchinese.dto.user.RefreshTokenRequest;
import com.learningchinese.dto.user.RegisterRequest;
import com.learningchinese.dto.user.UpdateLevelRequest;
import com.learningchinese.exception.AccountAlreadyExistsException;
import com.learningchinese.exception.AuthErrorCode;
import com.learningchinese.exception.AuthException;
import com.learningchinese.model.user.UserLevel;
import com.learningchinese.model.user.UserProfile;
import com.learningchinese.repository.user.UserRepository;
import com.learningchinese.repository.user.UserRepository.Credentials;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final String dummyHash;

    UserService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokens) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public void register(RegisterRequest form) {
        String email = normalizeEmail(form.email());
        var user = new UserProfile(UUID.randomUUID().toString(), form.displayName().strip(), null);
        try {
            users.insertUser(user, email, passwordEncoder.encode(form.password()));
        } catch (DuplicateKeyException exception) {
            throw new AccountAlreadyExistsException(exception);
        }
    }

    public ResponseEntity<AccessTokenResponse> login(LoginRequest form) {
        var credentials = users.findCredentials(normalizeEmail(form.email()));
        // Chạy PBKDF2 cả khi email vắng mặt để giảm chênh lệch thời gian phản hồi.
        String hash = credentials.map(Credentials::passwordHash).orElse(dummyHash);
        if (!passwordEncoder.matches(form.password(), hash) || credentials.isEmpty()) {
            throw new AuthException(AuthErrorCode.INVALID_CREDENTIALS);
        }
        return tokenResponse(tokens.issue(credentials.get().profile()));
    }

    public ResponseEntity<AccessTokenResponse> refresh(RefreshTokenRequest form) {
        return tokenResponse(tokens.refresh(form.refreshToken()));
    }

    public ResponseEntity<Void> logout(RefreshTokenRequest form) {
        tokens.revoke(form.refreshToken());
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    public UserProfile getProfile(String userId) {
        return users.findProfile(userId).orElseThrow(() -> new AuthException(AuthErrorCode.ACCESS_TOKEN_INVALID));
    }

    public List<UserLevel> listLevels() {
        return users.listLevels();
    }

    public void selectLevel(String userId, UpdateLevelRequest selection) {
        int levelId = selection.levelId();
        if (!users.levelExists(levelId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (!users.updateLevel(userId, levelId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private static ResponseEntity<AccessTokenResponse> tokenResponse(AccessTokenResponse body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    private static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
