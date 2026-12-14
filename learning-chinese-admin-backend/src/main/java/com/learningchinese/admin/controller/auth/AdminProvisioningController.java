package com.learningchinese.admin.controller.auth;

import jakarta.validation.Valid;

import com.learningchinese.admin.dto.auth.CreateAccountRequest;
import com.learningchinese.admin.service.auth.AdminAccountService;
import com.learningchinese.admin.service.auth.AdminAccountService.Profile;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AdminProvisioningController {

    private final AdminAccountService adminAccountService;

    AdminProvisioningController(AdminAccountService adminAccountService) {
        this.adminAccountService = adminAccountService;
    }

    @PostMapping(path = "/api/admin/accounts", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Profile create(@Valid @RequestBody CreateAccountRequest input) {
        return adminAccountService.create(input);
    }
}
