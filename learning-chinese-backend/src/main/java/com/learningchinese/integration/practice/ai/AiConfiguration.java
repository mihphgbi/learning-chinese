package com.learningchinese.integration.practice.ai;

import java.util.List;
import java.util.Optional;

import com.learningchinese.model.practice.PracticeWord;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import tools.jackson.databind.ObjectMapper;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(AiProperties.class)
class AiConfiguration {

    @Bean
    AiExerciseClient aiExerciseClient(AiProperties properties, ObjectMapper objectMapper) {
        return switch (properties.provider().toLowerCase(java.util.Locale.ROOT)) {
            case "gemini" -> properties.gemini().apiKey().isBlank()
                    ? new DisabledAiExerciseClient("gemini-unconfigured")
                    : new GeminiAiExerciseClient(properties, objectMapper);
            case "ollama" -> new OllamaAiExerciseClient(properties, objectMapper);
            default -> new DisabledAiExerciseClient("none");
        };
    }

    private static final class DisabledAiExerciseClient implements AiExerciseClient {

        private final String name;

        DisabledAiExerciseClient(String name) {
            this.name = name;
        }

        @Override
        public boolean isAvailable() {
            return false;
        }

        @Override
        public String providerName() {
            return name;
        }

        @Override
        public Optional<WritingDraft> generateWritingPrompt(String levelCode, List<PracticeWord> words) {
            return Optional.empty();
        }

        @Override
        public Optional<WritingFeedback> gradeWriting(
                String levelCode,
                String prompt,
                List<String> criteria,
                String response) {
            return Optional.empty();
        }
    }
}
