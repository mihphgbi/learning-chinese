package com.learningchinese.admin.security.auth;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;

import com.learningchinese.admin.repository.auth.AdminAccountRepository;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;

@Configuration(proxyBeanMethods = false)
public class AdminSecurity {

    @Bean
    PasswordEncoder adminPasswordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    UserDetailsService adminUserDetails(AdminAccountRepository adminAccountRepository) {
        return username -> adminAccountRepository.findByUsername(username)
                .map(account -> User.withUsername(account.username())
                        .password(account.passwordHash()).roles("ADMIN").build())
                .orElseThrow(() -> new UsernameNotFoundException("Admin account unavailable"));
    }

    @Bean
    SecurityFilterChain adminFilters(HttpSecurity http, AdminTokens adminTokens, AdminLoginHandlers loginHandlers,
            AdminSetupToken setupToken) throws Exception {
        var paths = PathPatternRequestMatcher.withDefaults();
        String loginPath = "/api/admin/auth/login";
        var provisionAccount = paths.matcher(HttpMethod.POST, "/api/admin/accounts");
        var protectedEndpoints = new OrRequestMatcher(
                paths.matcher(HttpMethod.GET, "/api/admin/auth/me"),
                paths.matcher(HttpMethod.GET, "/api/admin/vocabulary"),
                paths.matcher(HttpMethod.PUT, "/api/admin/vocabulary/{id}"),
                paths.matcher(HttpMethod.PUT, "/api/admin/vocabulary/{id}/classification"),
                paths.matcher(HttpMethod.POST, "/api/admin/vocabulary/lessons"),
                paths.matcher(HttpMethod.POST, "/api/admin/vocabulary/preview"),
                paths.matcher(HttpMethod.POST, "/api/admin/vocabulary/import"));

        var defaultBearerTokenResolver = new DefaultBearerTokenResolver();
        return http
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(AbstractHttpConfigurer::disable)
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(provisionAccount).access((authentication, context) -> new AuthorizationDecision(
                                setupToken.matches(context.getRequest().getHeader(AdminSetupToken.HEADER))))
                        .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.POST, loginPath).permitAll()
                        .requestMatchers(protectedEndpoints).hasRole("ADMIN")
                        .anyRequest().denyAll())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        (request, response, exception) -> response.setStatus(HttpServletResponse.SC_UNAUTHORIZED)))
                // Chỉ đọc JWT tại API cần ROLE_ADMIN. Login và tạo tài khoản có cơ chế riêng.
                .oauth2ResourceServer(resource -> resource
                        .bearerTokenResolver(request -> protectedEndpoints.matches(request)
                                ? defaultBearerTokenResolver.resolve(request) : null)
                        .jwt(jwt -> jwt.decoder(adminTokens.decoder()).jwtAuthenticationConverter(token ->
                                new JwtAuthenticationToken(token, AuthorityUtils.createAuthorityList("ROLE_ADMIN")))))
                .formLogin(login -> login.loginPage(loginPath)
                        .loginProcessingUrl(loginPath)
                        .successHandler((request, response, auth) -> loginHandlers.success(response, auth.getName()))
                        .failureHandler((request, response, exception) -> loginHandlers.failure(response, exception)))
                .build();
    }
}
