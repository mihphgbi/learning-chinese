package com.learningchinese.config;

import jakarta.servlet.DispatcherType;

import com.learningchinese.exception.AuthErrorCode;
import com.learningchinese.exception.AuthException;
import com.learningchinese.service.user.TokenService;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationConverter;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.web.servlet.HandlerExceptionResolver;

@Configuration(proxyBeanMethods = false)
class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, TokenService tokens,
            @Qualifier("handlerExceptionResolver") HandlerExceptionResolver errors) throws Exception {
        var paths = PathPatternRequestMatcher.withDefaults();
        var publicEndpoints = new OrRequestMatcher(
                paths.matcher(HttpMethod.POST, "/api/users/register"),
                paths.matcher(HttpMethod.POST, "/api/users/login"),
                paths.matcher(HttpMethod.POST, "/api/users/refresh"),
                paths.matcher(HttpMethod.POST, "/api/users/logout"),
                paths.matcher(HttpMethod.GET, "/actuator/health"));
        var bearerTokens = new BearerTokenAuthenticationConverter();
        AuthenticationEntryPoint unauthorized = (request, response, failure) -> {
            AuthErrorCode code = AuthErrorCode.AUTHENTICATION_REQUIRED;
            if (failure instanceof OAuth2AuthenticationException) {
                code = AuthErrorCode.ACCESS_TOKEN_INVALID;
                if (failure.getCause() instanceof JwtValidationException validation
                        && validation.getErrors().stream().anyMatch(error ->
                                AuthErrorCode.ACCESS_TOKEN_EXPIRED.name().equals(error.getErrorCode()))) {
                    code = AuthErrorCode.ACCESS_TOKEN_EXPIRED;
                }
            }
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
            errors.resolveException(request, response, null, new AuthException(code));
        };

        return http
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(AbstractHttpConfigurer::disable)
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(publicEndpoints).permitAll()
                        .requestMatchers(paths.matcher("/api/**")).authenticated()
                        .anyRequest().denyAll())
                .exceptionHandling(handling -> handling.authenticationEntryPoint(unauthorized))
                .oauth2ResourceServer(resource -> resource
                        .authenticationEntryPoint(unauthorized)
                        .authenticationConverter(request ->
                                publicEndpoints.matches(request) ? null : bearerTokens.convert(request))
                        .jwt(jwt -> jwt.decoder(tokens.decoder())))
                .build();
    }
}
