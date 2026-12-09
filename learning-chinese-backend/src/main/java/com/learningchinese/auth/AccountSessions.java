package com.learningchinese.auth;

import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Component;

@Component
class AccountSessions {

    private final HttpSessionSecurityContextRepository repository = new HttpSessionSecurityContextRepository();

    HttpSessionSecurityContextRepository repository() {
        return repository;
    }

    void signIn(String userId, HttpServletRequest request, HttpServletResponse response) {
        clear(request);
        request.getSession().setMaxInactiveInterval(-1);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(userId, null, List.of()));
        SecurityContextHolder.setContext(context);
        repository.saveContext(context, request, response);
    }

    void clear(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }
}
