package com.learningchinese.dto.user;

import com.learningchinese.model.user.UserProfile;

public record AccessTokenResponse(String accessToken, String refreshToken, String tokenType,
                                  UserProfile profile) {
}
