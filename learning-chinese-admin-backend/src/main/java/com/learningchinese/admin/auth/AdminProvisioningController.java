package com.learningchinese.admin.auth;

import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class AdminProvisioningController {

    static final String ACCOUNTS_PATH = "/api/admin/accounts";

    private final AdminAccounts accounts;
    private final PasswordEncoder encoder;

    AdminProvisioningController(AdminAccounts accounts, PasswordEncoder encoder) {
        this.accounts = accounts;
        this.encoder = encoder;
    }

    @PostMapping(path = ACCOUNTS_PATH, consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    AdminAuthController.Profile create(@Valid @RequestBody CreateAccount input) {
        String displayName = input.displayName() == null || input.displayName().isBlank()
                ? "Quản trị viên" : input.displayName().strip();
        try {
            var account = accounts.create(input.username(), displayName, encoder.encode(input.password()));
            return new AdminAuthController.Profile(account.id(), account.username(), account.displayName());
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tên đăng nhập đã được sử dụng.", exception);
        }
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String, String> invalidRequest() {
        return Map.of("message", "Kiểm tra định dạng JSON, tên đăng nhập và độ dài mật khẩu.");
    }

    record CreateAccount(@NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{3,64}") String username,
            @NotBlank @Size(min = 12, max = 128) String password,
            @Size(max = 100) String displayName) { }
}
