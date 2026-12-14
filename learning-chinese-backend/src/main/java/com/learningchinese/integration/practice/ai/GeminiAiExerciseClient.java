package com.learningchinese.integration.practice.ai;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.learningchinese.model.practice.PracticeWord;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import tools.jackson.databind.ObjectMapper;

/**
 * Calls Google Gemini API (supports free-tier Google AI Studio API keys) in JSON mode.
 */
class GeminiAiExerciseClient implements AiExerciseClient {

    private static final Logger LOG = LoggerFactory.getLogger(GeminiAiExerciseClient.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    GeminiAiExerciseClient(AiProperties properties, ObjectMapper objectMapper) {
        this.apiKey = properties.gemini().apiKey();
        this.model = properties.gemini().model();
        this.objectMapper = objectMapper;
        this.restClient = AiJsonSupport.buildRestClient(properties.gemini().baseUrl(), properties.timeout());
    }

    @Override
    public boolean isAvailable() {
        return !apiKey.isBlank();
    }

    @Override
    public String providerName() {
        return "gemini:" + model;
    }

    @Override
    public Optional<WritingDraft> generateWritingPrompt(String levelCode, List<PracticeWord> words) {
        return requestJson(AiJsonSupport.buildWritingPromptInstruction(levelCode, words))
                .flatMap(text -> AiJsonSupport.parseWritingDraft(objectMapper, text));
    }

    @Override
    public Optional<WritingFeedback> gradeWriting(
            String levelCode,
            String prompt,
            List<String> criteria,
            String response) {
        return requestJson(AiJsonSupport.buildWritingGradeInstruction(levelCode, prompt, criteria, response))
                .flatMap(text -> AiJsonSupport.parseWritingFeedback(objectMapper, text));
    }

    private Optional<String> requestJson(String instruction) {
        if (!isAvailable()) {
            return Optional.empty();
        }
        var body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", instruction)))),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "temperature", 0.4));
        try {
            var response = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(GeminiResponse.class);
            if (response == null || response.candidates() == null || response.candidates().isEmpty()) {
                return Optional.empty();
            }
            var content = response.candidates().getFirst().content();
            if (content == null || content.parts() == null || content.parts().isEmpty()) {
                return Optional.empty();
            }
            return Optional.ofNullable(content.parts().getFirst().text());
        } catch (RestClientException exception) {
            LOG.warn("Gemini exercise request failed, falling back to rule-based: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private record GeminiResponse(List<Candidate> candidates) { }
    private record Candidate(Content content) { }
    private record Content(List<Part> parts) { }
    private record Part(String text) { }
}
