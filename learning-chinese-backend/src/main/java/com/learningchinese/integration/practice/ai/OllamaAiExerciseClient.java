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
 * Calls a local Ollama server (0-cost local LLM such as Qwen 2.5) in JSON mode.
 */
class OllamaAiExerciseClient implements AiExerciseClient {

    private static final Logger LOG = LoggerFactory.getLogger(OllamaAiExerciseClient.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String model;

    OllamaAiExerciseClient(AiProperties properties, ObjectMapper objectMapper) {
        this.model = properties.ollama().model();
        this.objectMapper = objectMapper;
        this.restClient = AiJsonSupport.buildRestClient(properties.ollama().baseUrl(), properties.timeout());
    }

    @Override
    public boolean isAvailable() {
        return true;
    }

    @Override
    public String providerName() {
        return "ollama:" + model;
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
        var body = Map.of(
                "model", model,
                "stream", false,
                "format", "json",
                "messages", List.of(Map.of("role", "user", "content", instruction)));
        try {
            var response = restClient.post()
                    .uri("/api/chat")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(OllamaResponse.class);
            if (response == null || response.message() == null) {
                return Optional.empty();
            }
            return Optional.ofNullable(response.message().content());
        } catch (RestClientException exception) {
            LOG.warn("Ollama exercise request failed, falling back to rule-based: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private record OllamaResponse(OllamaMessage message) { }
    private record OllamaMessage(String content) { }
}
