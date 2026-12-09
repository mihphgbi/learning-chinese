package com.learningchinese.auth;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class AccountSessionsTests {

    @Test
    void signInReplacesTheAnonymousSessionWithOneThatDoesNotTimeOut() {
        var sessions = new AccountSessions();
        var request = new MockHttpServletRequest();
        var response = new MockHttpServletResponse();
        var anonymousSession = request.getSession();
        anonymousSession.setMaxInactiveInterval(1800);
        String previousId = anonymousSession.getId();

        try {
            sessions.signIn("learner", request, response);

            assertNotEquals(previousId, request.getSession(false).getId());
            assertEquals(-1, request.getSession(false).getMaxInactiveInterval());
            assertEquals("learner", sessions.repository().loadDeferredContext(request).get()
                    .getAuthentication().getName());
        } finally {
            sessions.clear(request);
        }

        assertNull(request.getSession(false));
    }
}
