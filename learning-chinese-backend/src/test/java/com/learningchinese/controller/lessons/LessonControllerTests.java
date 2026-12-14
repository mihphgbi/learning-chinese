package com.learningchinese.controller.lessons;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;


import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import(LessonControllerTests.FailingController.class)
@ExtendWith(OutputCaptureExtension.class)
class LessonControllerTests {

    @LocalServerPort
    private int port;

    @Test
    void returnsThePublicMessageAndLogsBothKindsOfServerError(CapturedOutput output) throws Exception {
        var json = new ObjectMapper();
        var expected = json.readTree("""
                {"message":"Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau."}
                """);
        try (var client = HttpClient.newHttpClient()) {
            var registration = client.send(request("/api/users/register")
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"displayName":"Error test","email":"error@example.com","password":"lesson-password"}
                            """)).build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(201, registration.statusCode(), registration.body());
            var login = client.send(request("/api/users/login")
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"email":"error@example.com","password":"lesson-password"}
                            """)).build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(200, login.statusCode(), login.body());
            String token = "Bearer " + json.readTree(login.body()).get("accessToken").asString();
            for (String error : new String[]{"unexpected", "status"}) {
                var response = client.send(request("/api/lesson-test-error?testError=" + error)
                        .header("Authorization", token)
                        .header("Accept", "application/json").build(), HttpResponse.BodyHandlers.ofString());
                assertEquals(500, response.statusCode(), response.body());
                assertEquals(expected, json.readTree(response.body()));
            }
        }
        assertTrue(output.getAll().contains("HTTP 500 for /api/lesson-test-error"));
        assertTrue(output.getAll().contains("java.lang.IllegalStateException: unexpected learner failure"));
        assertTrue(output.getAll().contains("explicit learner failure"));
    }

    @Test
    void returnsJsonForMalformedAndInvalidRegistrationRequests() throws Exception {
        var json = new ObjectMapper();
        try (var client = HttpClient.newHttpClient()) {
            for (String body : new String[]{"{", "{}"}) {
                var response = client.send(request("/api/users/register")
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(body))
                        .build(), HttpResponse.BodyHandlers.ofString());
                assertEquals(400, response.statusCode(), response.body());
                assertEquals("Kiểm tra định dạng JSON và dữ liệu đã nhập.",
                        json.readTree(response.body()).get("message").asString());
            }
        }
    }

    @Test
    void listsLessonsAndVocabularyAfterTheLearnerChoosesALevel() throws Exception {
        var json = new ObjectMapper();

        try (var client = HttpClient.newHttpClient()) {
            var registration = client.send(request("/api/users/register")
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"displayName":"Lesson test","email":"lesson@example.com","password":"lesson-password"}
                            """))
                    .build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(201, registration.statusCode(), registration.body());
            var login = client.send(request("/api/users/login")
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"email":"lesson@example.com","password":"lesson-password"}
                            """))
                    .build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(200, login.statusCode(), login.body());
            String token = "Bearer " + json.readTree(login.body()).get("accessToken").asString();

            var missingLevel = get(client, "/api/lessons", token);
            assertEquals(409, missingLevel.statusCode());
            assertEquals("Không thể xử lý yêu cầu.", json.readTree(missingLevel.body()).get("message").asString());

            var level = client.send(request("/api/users/me/level")
                    .header("Authorization", token)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{\"levelId\":1}"))
                    .build(), HttpResponse.BodyHandlers.ofString());
            assertEquals(204, level.statusCode(), level.body());

            var catalog = get(client, "/api/lessons", token);
            assertEquals(200, catalog.statusCode(), catalog.body());
            var lessons = json.readTree(catalog.body());
            assertEquals("HSK1", lessons.get("levelCode").asString());
            var firstLesson = lessons.get("lessons").get(0);

            var vocabulary = get(client, "/api/lessons/" + firstLesson.get("id").asString() + "/vocabulary", token);
            assertEquals(200, vocabulary.statusCode(), vocabulary.body());
            var deck = json.readTree(vocabulary.body());
            assertEquals(firstLesson.get("title").asString(), deck.get("lessonTitle").asString());
            assertEquals("你好", deck.get("words").get(0).get("hanzi").asString());
            assertEquals(404, get(client, "/api/lessons/" + Long.MAX_VALUE + "/vocabulary", token).statusCode());
        }
    }

    private HttpResponse<String> get(HttpClient client, String path, String token) throws Exception {
        return client.send(request(path).header("Authorization", token).build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
    }

    @TestComponent
    @RestController
    static class FailingController {
        @GetMapping(path = "/api/lesson-test-error", params = "testError")
        void fail(@RequestParam("testError") String error) {
            if (error.equals("status")) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "explicit learner failure");
            }
            throw new IllegalStateException("unexpected learner failure");
        }
    }
}
