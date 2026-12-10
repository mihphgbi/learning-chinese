package com.learningchinese.admin.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

@Configuration(proxyBeanMethods = false)
class AdminSecurity {

    static final String AUTH_PATH = "/api/admin/auth";

    @Bean
    PasswordEncoder adminPasswordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    UserDetailsService adminUserDetails(AdminAccounts accounts) {
        return username -> accounts.findByUsername(username)
                .map(account -> User.withUsername(account.username())
                        .password(account.passwordHash()).roles("ADMIN").build())
                .orElseThrow(() -> new UsernameNotFoundException("Admin account unavailable"));
    }

    @Bean
    SecurityFilterChain adminFilters(HttpSecurity http, @Value("${ADMIN_SETUP_TOKEN:}") String setupToken) throws Exception {
        byte[] expectedSetupToken = setupToken.getBytes(StandardCharsets.UTF_8);
        var provisionAccount = PathPatternRequestMatcher.withDefaults()
                .matcher(HttpMethod.POST, AdminProvisioningController.ACCOUNTS_PATH);

        return http
                .requestCache(cache -> cache.disable())
                .csrf(csrf -> csrf.ignoringRequestMatchers(provisionAccount))
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(provisionAccount).access((authentication, context) -> {
                            String token = context.getRequest().getHeader("X-Admin-Setup-Token");
                            boolean allowed = !setupToken.isBlank() && expectedSetupToken.length >= 32 && token != null
                                    && MessageDigest.isEqual(expectedSetupToken, token.getBytes(StandardCharsets.UTF_8));
                            return new AuthorizationDecision(allowed);
                        })
                        .requestMatchers(HttpMethod.GET, "/actuator/health", AUTH_PATH + "/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, AUTH_PATH + "/login").permitAll()
                        .requestMatchers(HttpMethod.GET, AUTH_PATH + "/me").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/admin/vocabulary").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/admin/vocabulary/{id}/classification").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/admin/vocabulary/preview", "/api/admin/vocabulary/import").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        (request, response, exception) -> response.setStatus(HttpServletResponse.SC_UNAUTHORIZED)))
                .formLogin(login -> login.loginPage(AUTH_PATH + "/login")
                        .loginProcessingUrl(AUTH_PATH + "/login")
                        .successHandler((request, response, auth) -> response.setStatus(HttpServletResponse.SC_NO_CONTENT))
                        .failureHandler((request, response, exception) -> {
                            int status = exception instanceof AuthenticationServiceException
                                    ? HttpServletResponse.SC_SERVICE_UNAVAILABLE : HttpServletResponse.SC_UNAUTHORIZED;
                            response.setStatus(status);
                        }))
                .logout(logout -> logout.logoutUrl(AUTH_PATH + "/logout")
                        .logoutSuccessHandler((request, response, auth) -> response.setStatus(HttpServletResponse.SC_NO_CONTENT)))
                .build();
    }
}
