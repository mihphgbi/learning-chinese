package com.learningchinese.auth;

import java.security.Principal;
import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
class AuthController {

    private final AuthAccounts accounts;
    private final AccountSessions sessions;
    private final OAuthClients oauth;

    AuthController(AuthAccounts accounts, AccountSessions sessions, OAuthClients oauth) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.oauth = oauth;
    }

    @GetMapping("/csrf")
    CsrfToken csrf(CsrfToken token) {
        return token;
    }

    @GetMapping("/providers")
    List<String> providers() {
        return oauth.enabledProviders();
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AuthAccounts.Profile register(@Valid @RequestBody Registration form, HttpServletRequest request,
            HttpServletResponse response) {
        AuthAccounts.Profile user;
        try {
            user = accounts.register(form.displayName(), form.email(), form.password());
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        sessions.signIn(user.id(), request, response);
        return user;
    }

    @PostMapping("/login")
    AuthAccounts.Profile login(@Valid @RequestBody Login form, HttpServletRequest request,
            HttpServletResponse response) {
        var user = accounts.authenticate(form.email(), form.password())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        sessions.signIn(user.id(), request, response);
        return user;
    }

    @GetMapping("/me")
    AuthAccounts.Profile me(Principal principal) {
        return accounts.findProfile(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    record Registration(
            @NotBlank @Size(max = 100) String displayName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 128) String password) { }

    record Login(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 128) String password) { }
}
