package com.learningchinese.exception;

import org.springframework.http.HttpStatus;

public enum AuthErrorCode {
    AUTHENTICATION_REQUIRED("Bạn cần đăng nhập."),
    INVALID_CREDENTIALS("Email hoặc mật khẩu chưa đúng."),
    ACCESS_TOKEN_INVALID("Access token không hợp lệ."),
    ACCESS_TOKEN_EXPIRED("Access token đã hết hạn."),
    REFRESH_TOKEN_INVALID("Refresh token đã hết hạn hoặc không hợp lệ.");

    private final HttpStatus status;
    private final String message;

    AuthErrorCode(String message) {
        this(HttpStatus.UNAUTHORIZED, message);
    }

    AuthErrorCode(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus status() {
        return status;
    }

    public String message() {
        return message;
    }
}
