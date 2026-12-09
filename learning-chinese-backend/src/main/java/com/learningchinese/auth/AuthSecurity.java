package com.learningchinese.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.session.config.SessionRepositoryCustomizer;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;

@Configuration(proxyBeanMethods = false)
class AuthSecurity {

    private static final String START = "/api/auth/oauth2";
    private static final String CALLBACK = "/api/auth/callback";

    @Bean
    PasswordEncoder passwordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    SessionRepositoryCustomizer<JdbcIndexedSessionRepository> deletePersistentSessions(
            @Value("classpath:db/queries/auth/delete-session.sql") Resource deleteQuery) throws IOException {
        // Spring Session's default delete-by-ID query excludes sessions without an inactivity timeout.
        String sql = deleteQuery.getContentAsString(StandardCharsets.UTF_8);
        return repository -> repository.setDeleteSessionQuery(sql);
    }

    @Bean
    SecurityFilterChain authFilters(HttpSecurity http, OAuthClients clients, AccountSessions sessions,
            AuthAccounts accounts) throws Exception {
        var resolver = new DefaultOAuth2AuthorizationRequestResolver(clients, START);
        resolver.setAuthorizationRequestCustomizer(builder -> {
            var registration = builder.build().getAttribute("registration_id");
            if ("apple".equals(registration)) {
                builder.additionalParameters(parameters -> parameters.put("response_mode", "form_post"));
            }
        });

        return http
                .securityContext(context -> context.securityContextRepository(sessions.repository()))
                .requestCache(cache -> cache.disable())
                .csrf(csrf -> csrf.ignoringRequestMatchers(
                        PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, CALLBACK + "/apple")))
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/actuator/health", START + "/{provider}", CALLBACK + "/{provider}").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf", "/api/auth/providers").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/me", "/api/auth/levels").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/auth/me/level").authenticated()
                        .anyRequest().denyAll())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        (request, response, exception) -> response.setStatus(HttpServletResponse.SC_UNAUTHORIZED)))
                .logout(logout -> logout.logoutUrl("/api/auth/logout")
                        .deleteCookies("LC_SESSION")
                        .logoutSuccessHandler((request, response, auth) -> response.setStatus(HttpServletResponse.SC_NO_CONTENT)))
                .oauth2Login(oauth -> oauth
                        .clientRegistrationRepository(clients)
                        .authorizedClientRepository(new SignInOnlyClients())
                        .loginPage(clients.frontendUrl("/login"))
                        .authorizationEndpoint(endpoint -> endpoint.authorizationRequestResolver(resolver))
                        .redirectionEndpoint(endpoint -> endpoint.baseUri(CALLBACK + "/*"))
                        .successHandler((request, response, authentication) ->
                                finishOAuth(request, response, (OAuth2AuthenticationToken) authentication, clients, accounts, sessions))
                        .failureHandler((request, response, exception) ->
                                redirect(response, clients.frontendUrl("/login?error=oauth"))))
                .build();
    }

    private void finishOAuth(HttpServletRequest request, HttpServletResponse response, OAuth2AuthenticationToken auth,
            OAuthClients clients, AuthAccounts accounts, AccountSessions sessions) throws IOException {
        String provider = auth.getAuthorizedClientRegistrationId();
        String subject = auth.getName();
        if (subject == null || subject.isBlank() || subject.length() > 255) {
            sessions.clear(request);
            redirect(response, clients.frontendUrl("/login?error=oauth"));
            return;
        }

        String name = auth.getPrincipal().getAttribute("name");
        String email = auth.getPrincipal().getAttribute("email");
        try {
            var profile = accounts.socialSignIn(provider, subject,
                    name == null || name.isBlank() || name.length() > 100 ? "Người học" : name.strip(),
                    email == null || email.isBlank() || email.length() > 254 ? null : email);
            sessions.signIn(profile.id(), request, response);
            redirect(response, clients.frontendUrl("/"));
        } catch (DataAccessException exception) {
            sessions.clear(request);
            redirect(response, clients.frontendUrl("/login?error=oauth"));
        }
    }

    private static void redirect(HttpServletResponse response, String location) {
        response.setStatus(HttpServletResponse.SC_SEE_OTHER);
        response.setHeader("Location", location);
    }

    private static class SignInOnlyClients implements OAuth2AuthorizedClientRepository {
        @Override
        public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(
                String registrationId, Authentication principal, HttpServletRequest request) {
            return null;
        }

        @Override
        public void saveAuthorizedClient(OAuth2AuthorizedClient client, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {
            // The application does not call provider APIs after sign-in.
        }

        @Override
        public void removeAuthorizedClient(String registrationId, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) { }
    }
}
