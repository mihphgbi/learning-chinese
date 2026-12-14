package com.learningchinese.controller.practice;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class PracticeControllerTests {
    private String accessToken;

    @LocalServerPort
    private int port;

    @Test
    void createsHybridPracticeSessionCachesQuestionsAndGradesAnswers() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var anonymous = postJson(client, "/api/practice/sessions", "{}");
            assertEquals(401, anonymous.statusCode());

            var registered = postJson(client, "/api/users/register", """
                    {"displayName":"Lan Anh","email":"lananh@example.com","password":"TiengTrung2026!"}
                    """);
            assertEquals(201, registered.statusCode(), registered.body());
            var login = postJson(client, request("/api/users/login"), """
                    {"email":"lananh@example.com","password":"TiengTrung2026!"}
                    """);
            assertEquals(200, login.statusCode(), login.body());
            accessToken = (String) parseMap(login.body()).get("accessToken");
            assertNotNull(accessToken);

            var setLevel = postJson(client, "/api/users/me/level", """
                    {"levelId":1}
                    """);
            assertEquals(204, setLevel.statusCode(), setLevel.body());

            var created = client.send(request("/api/practice/sessions")
                    .POST(HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(201, created.statusCode(), created.body());

            var session = parseMap(created.body());
            String sessionId = (String) session.get("id");
            assertEquals("HSK1", session.get("levelCode"));
            assertEquals("none", session.get("aiProvider"));

            @SuppressWarnings("unchecked")
            var questions = (List<Map<String, Object>>) session.get("questions");
            assertFalse(questions.isEmpty());
            assertTrue(questions.stream().anyMatch(q -> "MULTIPLE_CHOICE".equals(q.get("type"))));
            assertTrue(questions.stream().anyMatch(q -> "FILL_IN_BLANK".equals(q.get("type"))));
            assertTrue(questions.stream().anyMatch(q -> "WRITING".equals(q.get("type"))));

            var fetched = client.send(request("/api/practice/sessions/" + sessionId).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, fetched.statusCode(), fetched.body());
            assertEquals(questions.size(), ((List<?>) parseMap(fetched.body()).get("questions")).size());

            var fillBlank = questions.stream()
                    .filter(q -> "FILL_IN_BLANK".equals(q.get("type")))
                    .findFirst()
                    .orElseThrow();
            var fillResult = postJson(client, "/api/practice/sessions/" + sessionId + "/answers", """
                    {"questionId":%s,"response":"你好"}
                    """.formatted(fillBlank.get("id")));
            assertEquals(200, fillResult.statusCode(), fillResult.body());
            var fillBody = parseMap(fillResult.body());
            assertEquals("RULE_BASED", fillBody.get("gradedBy"));
            assertEquals("Chính xác!", fillBody.get("feedback"));

            var writing = questions.stream()
                    .filter(q -> "WRITING".equals(q.get("type")))
                    .findFirst()
                    .orElseThrow();
            var writingResult = postJson(client, "/api/practice/sessions/" + sessionId + "/answers", """
                    {"questionId":%s,"response":"你好，谢谢妈妈。"}
                    """.formatted(writing.get("id")));
            assertEquals(200, writingResult.statusCode(), writingResult.body());
            assertNotNull(parseMap(writingResult.body()).get("score"));

            var reloaded = client.send(request("/api/practice/sessions/" + sessionId).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, reloaded.statusCode());
            @SuppressWarnings("unchecked")
            var reloadedQuestions = (List<Map<String, Object>>) parseMap(reloaded.body()).get("questions");
            var answeredWriting = reloadedQuestions.stream()
                    .filter(q -> "WRITING".equals(q.get("type")))
                    .findFirst()
                    .orElseThrow();
            assertNotNull(answeredWriting.get("answer"));
        }
    }

    private HttpResponse<String> postJson(HttpClient client, String path, String body) throws Exception {
        return postJson(client, request(path), body);
    }

    private HttpResponse<String> postJson(HttpClient client, HttpRequest.Builder request, String body) throws Exception {
        return client.send(request
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest.Builder request(String path) {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
        return accessToken == null ? request : request.header("Authorization", "Bearer " + accessToken);
    }

    private static Map<String, Object> parseMap(String json) {
        return JsonParserFactory.getJsonParser().parseMap(json);
    }
}
