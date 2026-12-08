package com.learningchinese.auth;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.stereotype.Component;

@Component
class OAuthClients implements ClientRegistrationRepository {

    private final String origin;
    private final Map<String, ClientRegistration> registrations = new LinkedHashMap<>();

    OAuthClients(Environment environment, @Value("${app.origin}") String origin) {
        this.origin = origin.replaceFirst("/$", "");
        URI address = URI.create(this.origin);
        if (address.getHost() == null || address.getUserInfo() != null || address.getRawQuery() != null
                || address.getRawFragment() != null || !address.getPath().isEmpty()
                || !List.of("http", "https").contains(address.getScheme())) {
            throw new IllegalArgumentException("APP_ORIGIN must be an HTTP(S) origin without a path");
        }

        add(environment, "google", CommonOAuth2Provider.GOOGLE.getBuilder("google")
                .issuerUri("https://accounts.google.com"));
        add(environment, "facebook", ClientRegistration.withRegistrationId("facebook")
                .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_POST)
                .scope("public_profile", "email")
                .authorizationUri("https://www.facebook.com/v26.0/dialog/oauth")
                .tokenUri("https://graph.facebook.com/v26.0/oauth/access_token")
                .userInfoUri("https://graph.facebook.com/v26.0/me?fields=id,name,email")
                .userNameAttributeName("id")
                .clientName("Facebook"));

        add(environment, "apple", ClientRegistration.withRegistrationId("apple")
                .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_POST)
                .scope("openid", "email")
                .authorizationUri("https://appleid.apple.com/auth/authorize")
                .tokenUri("https://appleid.apple.com/auth/token")
                .jwkSetUri("https://appleid.apple.com/auth/keys")
                .issuerUri("https://appleid.apple.com")
                .userNameAttributeName("sub")
                .clientName("Apple"));

        if (registrations.containsKey("apple") && (!"https".equals(address.getScheme())
                || !environment.getProperty("server.servlet.session.cookie.secure", Boolean.class, false)
                || !"none".equalsIgnoreCase(environment.getProperty("server.servlet.session.cookie.same-site")))) {
            throw new IllegalArgumentException("Apple requires HTTPS and SESSION_COOKIE_SECURE=true, SESSION_COOKIE_SAME_SITE=none");
        }
    }

    @Override
    public ClientRegistration findByRegistrationId(String registrationId) {
        return registrations.get(registrationId);
    }

    List<String> enabledProviders() {
        return List.copyOf(registrations.keySet());
    }

    String frontendUrl(String path) {
        return origin + path;
    }

    private void add(Environment environment, String provider, ClientRegistration.Builder builder) {
        String prefix = provider.toUpperCase(java.util.Locale.ROOT);
        String clientId = environment.getProperty(prefix + "_CLIENT_ID", "");
        String secret = environment.getProperty(prefix + "_CLIENT_SECRET", "");
        if (clientId.isBlank() && secret.isBlank()) {
            return;
        }
        if (clientId.isBlank() || secret.isBlank()) {
            throw new IllegalArgumentException("Configure both " + prefix + "_CLIENT_ID and " + prefix + "_CLIENT_SECRET");
        }

        registrations.put(provider, builder
                .clientId(clientId)
                .clientSecret(secret)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri(frontendUrl("/api/auth/callback/" + provider))
                .build());
    }
}
