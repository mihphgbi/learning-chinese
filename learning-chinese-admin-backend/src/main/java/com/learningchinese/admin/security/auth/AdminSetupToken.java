package com.learningchinese.admin.security.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class AdminSetupToken {
    static final String HEADER = "X-Admin-Setup-Token";

    private final byte[] expected;
    private final boolean enabled;

    AdminSetupToken(@Value("${ADMIN_SETUP_TOKEN:}") String configuredToken) {
        expected = configuredToken.getBytes(StandardCharsets.UTF_8);
        // Endpoint tạo tài khoản chỉ mở khi có setup token đủ độ dài trong cấu hình.
        enabled = !configuredToken.isBlank() && expected.length >= 32;
    }

    boolean matches(String provided) {
        return enabled && provided != null && MessageDigest.isEqual(expected, provided.getBytes(StandardCharsets.UTF_8));
    }
}
