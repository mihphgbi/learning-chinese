package com.learningchinese.admin.exception;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
class ApiExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> requestError(ResponseStatusException exception) {
        if (exception.getStatusCode().value() == HttpStatus.INTERNAL_SERVER_ERROR.value()) {
            // Let Spring Boot's /error dispatch apply the common HTTP 500 response.
            throw exception;
        }

        String message = exception.getStatusCode().is4xxClientError() && exception.getReason() != null
                ? exception.getReason() : "Không thể xử lý yêu cầu.";
        return ResponseEntity.status(exception.getStatusCode())
                .headers(exception.getHeaders())
                .body(Map.of("message", message));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String, String> invalidRequest() {
        return Map.of("message", "Kiểm tra định dạng JSON và dữ liệu đã nhập.");
    }
}
