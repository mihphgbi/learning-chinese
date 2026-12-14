package com.learningchinese.integration.practice.ai;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

import com.sun.net.httpserver.HttpServer;
import com.learningchinese.model.practice.PracticeWord;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiExerciseClientTests {

    private static final List<PracticeWord> SAMPLE_WORDS = List.of(
            new PracticeWord(1L, "你好", "nǐ hǎo", "xin chào", "Cụm từ", "你好，我叫小明。", "Xin chào, tôi tên là Tiểu Minh."));

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void geminiClientParsesPromptAndGradingJsonAndDegradesOnError() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        try {
            server.createContext("/v1beta/models/gemini-test:generateContent", exchange -> {
                byte[] requestBody = exchange.getRequestBody().readAllBytes();
                String bodyText = new String(requestBody, StandardCharsets.UTF_8);
                String reply = bodyText.contains("chấm bài")
                        ? """
                          {"candidates":[{"content":{"parts":[{"text":"{\\"score\\":9.0,\\"feedback\\":\\"Câu tự nhiên và đúng ngữ pháp.\\"}"}]}}]}
                          """
                        : """
                          {"candidates":[{"content":{"parts":[{"text":"{\\"prompt\\":\\"Viết đoạn hội thoại chào hỏi ngắn.\\",\\"criteria\\":[\\"Dùng từ 你好\\"],\\"targetWords\\":[\\"你好\\"]}"}]}}]}
                          """;
                writeJson(exchange, 200, reply);
            });
            server.start();

            var baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            var props = new AiProperties(
                    "gemini",
                    Duration.ofSeconds(3),
                    new AiProperties.Gemini("free-test-key", "gemini-test", baseUrl),
                    new AiProperties.Ollama("http://127.0.0.1:11434", "qwen2.5:3b"));
            var client = new GeminiAiExerciseClient(props, objectMapper);

            var draft = client.generateWritingPrompt("HSK1", SAMPLE_WORDS).orElseThrow();
            assertEquals("Viết đoạn hội thoại chào hỏi ngắn.", draft.prompt());
            assertEquals(List.of("你好"), draft.targetWords());

            var feedback = client.gradeWriting("HSK1", draft.prompt(), draft.criteria(), "你好，我叫小明。").orElseThrow();
            assertEquals(0, new BigDecimal("9.0").compareTo(feedback.score()));
            assertEquals("Câu tự nhiên và đúng ngữ pháp.", feedback.feedback());

            var brokenProps = new AiProperties(
                    "gemini",
                    Duration.ofSeconds(1),
                    new AiProperties.Gemini("free-test-key", "missing-model", baseUrl),
                    props.ollama());
            var brokenClient = new GeminiAiExerciseClient(brokenProps, objectMapper);
            assertTrue(brokenClient.generateWritingPrompt("HSK1", SAMPLE_WORDS).isEmpty());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void ollamaClientParsesFencedJsonResponse() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        try {
            server.createContext("/api/chat", exchange -> writeJson(exchange, 200, """
                    {
                      "message": {
                        "content": "```json\\n{\\"prompt\\":\\"Giới thiệu bản thân trong 2 câu.\\",\\"criteria\\":[\\"Dùng từ 你好\\"],\\"targetWords\\":[\\"你好\\"]}\\n```"
                      }
                    }
                    """));
            server.start();

            var baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            var props = new AiProperties(
                    "ollama",
                    Duration.ofSeconds(3),
                    new AiProperties.Gemini("", "gemini-2.5-flash", "https://generativelanguage.googleapis.com"),
                    new AiProperties.Ollama(baseUrl, "qwen2.5:3b"));
            var client = new OllamaAiExerciseClient(props, objectMapper);

            var draft = client.generateWritingPrompt("HSK1", SAMPLE_WORDS).orElseThrow();
            assertEquals("Giới thiệu bản thân trong 2 câu.", draft.prompt());
            assertEquals(List.of("你好"), draft.targetWords());
        } finally {
            server.stop(0);
        }
    }

    private static void writeJson(com.sun.net.httpserver.HttpExchange exchange, int status, String json)
            throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }
}
