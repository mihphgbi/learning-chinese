package com.learningchinese.admin.security.auth;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

/** Ghi phản hồi JSON sau khi filter form login của Spring kiểm tra tài khoản admin. */
@Component
class AdminLoginHandlers {
    private final AdminTokens tokens;
    private final ObjectMapper json;

    AdminLoginHandlers(AdminTokens tokens, ObjectMapper json) {
        this.tokens = tokens;
        this.json = json;
    }

    void success(HttpServletResponse response, String username) throws IOException {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(response.getOutputStream(), tokens.issue(username));
    }

    void failure(HttpServletResponse response, AuthenticationException exception) {
        // UI có thể phân biệt lỗi dịch vụ xác thực (503) với thông tin đăng nhập sai (401).
        int status = exception instanceof AuthenticationServiceException
                ? HttpServletResponse.SC_SERVICE_UNAVAILABLE : HttpServletResponse.SC_UNAUTHORIZED;
        response.setStatus(status);
    }
}
