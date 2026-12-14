package com.learningchinese.integration.practice.ai;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import com.learningchinese.model.practice.PracticeWord;

/**
 * Contract for generating and grading Chinese practice exercises via an optional AI provider.
 * Implementations return {@link Optional#empty()} on missing configuration or provider errors so
 * callers can degrade cleanly to rule-based generation.
 */
public interface AiExerciseClient {

    boolean isAvailable();

    String providerName();

    Optional<WritingDraft> generateWritingPrompt(String levelCode, List<PracticeWord> words);

    Optional<WritingFeedback> gradeWriting(String levelCode, String prompt, List<String> criteria, String response);

    record WritingDraft(String prompt, List<String> criteria, List<String> targetWords) { }

    record WritingFeedback(BigDecimal score, String feedback) { }
}
