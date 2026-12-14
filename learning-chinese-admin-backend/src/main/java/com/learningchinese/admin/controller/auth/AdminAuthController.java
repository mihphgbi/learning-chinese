package com.learningchinese.admin.controller.auth;

import com.learningchinese.admin.service.auth.AdminAccountService;
import com.learningchinese.admin.service.auth.AdminAccountService.Profile;

import org.springframework.security.core.annotation.CurrentSecurityContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AdminAuthController {

    private final AdminAccountService adminAccountService;

    AdminAuthController(AdminAccountService adminAccountService) {
        this.adminAccountService = adminAccountService;
    }

    @GetMapping("/api/admin/auth/me")
    Profile me(@CurrentSecurityContext(expression = "authentication.name") String username) {
        return adminAccountService.profile(username);
    }
}
