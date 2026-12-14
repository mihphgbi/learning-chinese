package com.learningchinese.admin.service.auth;

import com.learningchinese.admin.dto.auth.CreateAccountRequest;
import com.learningchinese.admin.repository.auth.AdminAccountRepository;
import com.learningchinese.admin.repository.auth.AdminAccountRepository.Account;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminAccountService {

    private final AdminAccountRepository adminAccountRepository;
    private final PasswordEncoder passwordEncoder;

    AdminAccountService(AdminAccountRepository adminAccountRepository, PasswordEncoder passwordEncoder) {
        this.adminAccountRepository = adminAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Profile profile(String username) {
        return adminAccountRepository.findByUsername(username).map(Profile::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public Profile create(CreateAccountRequest input) {
        String displayName = input.displayName();
        String name = displayName == null || displayName.isBlank() ? "Quản trị viên" : displayName.strip();
        try {
            return Profile.from(adminAccountRepository.create(input.username(), name, passwordEncoder.encode(input.password())));
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tên đăng nhập đã được sử dụng.", exception);
        }
    }

    public record Profile(String id, String username, String displayName) {

        private static Profile from(Account account) {
            return new Profile(account.id(), account.username(), account.displayName());
        }
    }
}
