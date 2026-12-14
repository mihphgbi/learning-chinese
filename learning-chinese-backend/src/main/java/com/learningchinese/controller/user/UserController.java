package com.learningchinese.controller.user;

import java.util.List;

import jakarta.validation.Valid;
import com.learningchinese.dto.user.AccessTokenResponse;
import com.learningchinese.dto.user.LoginRequest;
import com.learningchinese.dto.user.RefreshTokenRequest;
import com.learningchinese.dto.user.RegisterRequest;
import com.learningchinese.dto.user.UpdateLevelRequest;
import com.learningchinese.model.user.UserLevel;
import com.learningchinese.model.user.UserProfile;
import com.learningchinese.service.user.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
class UserController {

    private final UserService users;

    UserController(UserService users) {
        this.users = users;
    }

    @PostMapping(path = "/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    void register(@Valid @RequestBody RegisterRequest form) {
        users.register(form);
    }

    @PostMapping(path = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<AccessTokenResponse> login(@Valid @RequestBody LoginRequest form) {
        return users.login(form);
    }

    @PostMapping(path = "/refresh", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<AccessTokenResponse> refresh(@Valid @RequestBody RefreshTokenRequest form) {
        return users.refresh(form);
    }

    @PostMapping(path = "/logout", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Void> logout(@Valid @RequestBody RefreshTokenRequest form) {
        return users.logout(form);
    }

    @GetMapping("/me")
    UserProfile me(@AuthenticationPrincipal(expression = "name") String userId) {
        return users.getProfile(userId);
    }

    @GetMapping("/levels")
    List<UserLevel> levels() {
        return users.listLevels();
    }

    @PostMapping("/me/level")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateLevel(@AuthenticationPrincipal(expression = "name") String userId,
                     @Valid @RequestBody UpdateLevelRequest selection) {
        users.selectLevel(userId, selection);
    }
}
