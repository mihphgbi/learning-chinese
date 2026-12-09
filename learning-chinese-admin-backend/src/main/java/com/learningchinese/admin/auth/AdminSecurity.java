package com.learningchinese.admin.auth;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration(proxyBeanMethods = false)
class AdminSecurity {

    static final String AUTH_PATH = "/api/admin/auth";

    @Bean
    PasswordEncoder adminPasswordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    UserDetailsService adminUserDetails(AdminAccounts accounts) {
        return email -> accounts.findByEmail(email)
                .map(account -> User.withUsername(account.email())
                        .password(account.passwordHash()).roles("ADMIN").build())
                .orElseThrow(() -> new UsernameNotFoundException("Admin account unavailable"));
    }

    @Bean
    SecurityFilterChain adminFilters(HttpSecurity http) throws Exception {
        return http
                .requestCache(cache -> cache.disable())
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health", AUTH_PATH + "/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, AUTH_PATH + "/login").permitAll()
                        .requestMatchers(HttpMethod.GET, AUTH_PATH + "/me").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        (request, response, exception) -> response.setStatus(HttpServletResponse.SC_UNAUTHORIZED)))
                .formLogin(login -> login.loginPage(AUTH_PATH + "/login")
                        .loginProcessingUrl(AUTH_PATH + "/login")
                        .usernameParameter("email")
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
