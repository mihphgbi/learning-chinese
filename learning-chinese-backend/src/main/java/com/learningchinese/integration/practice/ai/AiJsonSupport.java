package com.learningchinese.integration.practice.ai;

import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

import com.learningchinese.model.practice.PracticeWord;

import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.ObjectMapper;

/**
 * Shared helpers for JSON-mode LLM HTTP clients.
 */
final class AiJsonSupport {

    private AiJsonSupport() { }

    static RestClient buildRestClient(String baseUrl, Duration timeout) {
        var httpClient = HttpClient.newBuilder().connectTimeout(timeout).build();
        var requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(timeout);
        return RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    static String buildWritingPromptInstruction(String levelCode, List<PracticeWord> words) {
        var vocabSummary = new StringBuilder();
        for (var word : words) {
            vocabSummary.append("- ")
                    .append(word.hanzi())
                    .append(" (").append(word.pinyin()).append("): ")
                    .append(word.meaningVi())
                    .append("\n");
        }
        return """
                Bạn là trợ lý tạo bài tập tiếng Trung trình độ %s cho người Việt.
                Dựa trên các từ vựng sau:
                %s
                Hãy tạo 1 đề bài viết đoạn văn ngắn (2-4 câu) bằng tiếng Trung để luyện các từ trên.
                Chỉ trả về JSON hợp lệ đúng cấu trúc:
                {
                  "prompt": "Đề bài hướng dẫn bằng tiếng Việt, nêu rõ ngữ cảnh và số câu",
                  "criteria": ["Tiêu chí 1", "Tiêu chí 2", "Tiêu chí 3"],
                  "targetWords": ["từ Hán 1", "từ Hán 2"]
                }
                """.formatted(levelCode, vocabSummary);
    }

    static String buildWritingGradeInstruction(
            String levelCode,
            String prompt,
            List<String> criteria,
            String response) {
        return """
                Bạn là giáo viên chấm bài viết tiếng Trung trình độ %s cho học viên Việt Nam.
                Đề bài: %s
                Tiêu chí: %s
                Bài làm của học viên: %s

                Hãy chấm điểm trên thang 0 đến 10 và nhận xét ngắn gọn, khích lệ bằng tiếng Việt (chỉ ra lỗi ngữ pháp/từ vựng nếu có).
                Chỉ trả về JSON hợp lệ đúng cấu trúc:
                {
                  "score": 8.5,
                  "feedback": "Nhận xét chi tiết bằng tiếng Việt"
                }
                """.formatted(levelCode, prompt, String.join("; ", criteria), response);
    }

    static Optional<AiExerciseClient.WritingDraft> parseWritingDraft(ObjectMapper mapper, String rawText) {
        String cleaned = stripCodeFence(rawText);
        if (cleaned == null) {
            return Optional.empty();
        }
        try {
            var draft = mapper.readValue(cleaned, AiExerciseClient.WritingDraft.class);
            if (draft.prompt() == null || draft.prompt().isBlank()) {
                return Optional.empty();
            }
            var criteria = draft.criteria() == null || draft.criteria().isEmpty()
                    ? List.of("Dùng đúng từ vựng mục tiêu", "Đúng ngữ pháp cơ bản")
                    : draft.criteria();
            var targets = draft.targetWords() == null ? List.<String>of() : draft.targetWords();
            return Optional.of(new AiExerciseClient.WritingDraft(draft.prompt().strip(), criteria, targets));
        } catch (RuntimeException exception) {
            return Optional.empty();
        }
    }

    static Optional<AiExerciseClient.WritingFeedback> parseWritingFeedback(ObjectMapper mapper, String rawText) {
        String cleaned = stripCodeFence(rawText);
        if (cleaned == null) {
            return Optional.empty();
        }
        try {
            var feedback = mapper.readValue(cleaned, AiExerciseClient.WritingFeedback.class);
            if (feedback.score() == null || feedback.feedback() == null || feedback.feedback().isBlank()) {
                return Optional.empty();
            }
            BigDecimal clamped = feedback.score().max(BigDecimal.ZERO).min(BigDecimal.TEN);
            return Optional.of(new AiExerciseClient.WritingFeedback(clamped, feedback.feedback().strip()));
        } catch (RuntimeException exception) {
            return Optional.empty();
        }
    }

    private static String stripCodeFence(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            int lastFence = trimmed.lastIndexOf("```");
            if (firstNewline > 0 && lastFence > firstNewline) {
                return trimmed.substring(firstNewline + 1, lastFence).trim();
            }
        }
        return trimmed;
    }
}
