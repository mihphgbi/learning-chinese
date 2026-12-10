package com.learningchinese.admin.auth;

import java.security.Principal;

import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping(AdminSecurity.AUTH_PATH)
class AdminAuthController {

    private final AdminAccounts accounts;

    AdminAuthController(AdminAccounts accounts) {
        this.accounts = accounts;
    }

    @GetMapping("/csrf")
    CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getHeaderName(), token.getToken());
    }

    @GetMapping("/me")
    Profile me(Principal principal) {
        var account = accounts.findByUsername(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return new Profile(account.id(), account.username(), account.displayName());
    }

    record CsrfResponse(String headerName, String token) { }

    record Profile(String id, String username, String displayName) { }
}
