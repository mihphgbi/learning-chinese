package com.learningchinese.service.practice;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

import com.learningchinese.dto.practice.CreateSessionRequest;
import com.learningchinese.dto.practice.SubmitAnswerRequest;
import com.learningchinese.integration.practice.ai.AiExerciseClient;
import com.learningchinese.model.practice.PracticeWord;
import com.learningchinese.repository.practice.PracticeRepository;
import com.learningchinese.service.user.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PracticeService {

    private static final BigDecimal OBJECTIVE_SCORE = BigDecimal.ONE;
    private static final BigDecimal WRITING_SCORE = BigDecimal.TEN;

    private final PracticeRepository practiceRepository;
    private final AiExerciseClient aiExerciseClient;

    private final UserService users;

    PracticeService(PracticeRepository practiceRepository, AiExerciseClient aiExerciseClient, UserService users) {
        this.practiceRepository = practiceRepository;
        this.aiExerciseClient = aiExerciseClient;
        this.users = users;
    }

    public SessionView createSession(String userId, CreateSessionRequest request) {
        var level = users.getProfile(userId).level();
        if (level == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }

        var words = practiceRepository.listVocabularyForLevel(level.id());
        if (words.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Trình độ này chưa có từ vựng đã xuất bản.");
        }

        boolean includeWriting = request == null || !Boolean.FALSE.equals(request.includeWriting());
        var drafts = buildHybridQuestions(level.code(), words, includeWriting);
        if (drafts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chưa đủ dữ liệu để tạo bài tập.");
        }

        long sessionId = practiceRepository.createSession(userId, level.id(), drafts);
        return getSession(userId, sessionId);
    }

    public SessionView getSession(String userId, long sessionId) {
        var session = practiceRepository.findSession(userId, sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var questions = session.questions().stream()
                .map(q -> new QuestionView(
                        String.valueOf(q.id()),
                        q.position(),
                        q.type(),
                        q.source(),
                        q.prompt(),
                        q.options(),
                        q.rubric(),
                        q.maxScore(),
                        q.answer()))
                .toList();
        return new SessionView(String.valueOf(session.id()), session.levelCode(), aiExerciseClient.providerName(), questions);
    }

    public AnswerResult submitAnswer(String userId, long sessionId, SubmitAnswerRequest request) {
        var level = users.getProfile(userId).level();
        var question = practiceRepository.findQuestion(userId, sessionId, request.questionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        String response = request.response().strip();
        Grading grading = switch (question.type()) {
            case "MULTIPLE_CHOICE" -> gradeMultipleChoice(question, response);
            case "FILL_IN_BLANK" -> gradeFillInBlank(question, response);
            case "WRITING" -> gradeWriting(level == null ? null : level.code(), question, response);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };

        practiceRepository.saveAnswer(question.id(), response, grading.score(), grading.feedback());
        return new AnswerResult(
                String.valueOf(question.id()),
                response,
                grading.score(),
                question.maxScore(),
                grading.feedback(),
                grading.gradedBy());
    }

    private List<PracticeRepository.QuestionDraft> buildHybridQuestions(
            String levelCode,
            List<PracticeWord> words,
            boolean includeWriting) {
        List<PracticeRepository.QuestionDraft> drafts = new ArrayList<>();
        List<PracticeWord> shuffled = new ArrayList<>(words);
        Collections.shuffle(shuffled);

        // 1) Rule-based MULTIPLE_CHOICE (0 cost, 0 latency, exact answer key)
        if (shuffled.size() >= 2) {
            int mcLimit = Math.min(2, shuffled.size());
            for (int i = 0; i < mcLimit; i++) {
                drafts.add(buildMultipleChoice(shuffled.get(i), shuffled));
            }
        }

        // 2) Rule-based FILL_IN_BLANK from published sentences (0 cost)
        for (var word : shuffled) {
            if (word.exampleZh() != null && word.exampleZh().contains(word.hanzi())) {
                drafts.add(buildFillInBlank(word));
                break;
            }
        }

        // 3) AI-generated WRITING (falls back to a rule-based writing prompt if AI is off or fails)
        if (includeWriting || drafts.isEmpty()) {
            var targetWords = shuffled.subList(0, Math.min(3, shuffled.size()));
            drafts.add(buildWritingQuestion(levelCode, targetWords));
        }

        return drafts;
    }

    private PracticeRepository.QuestionDraft buildMultipleChoice(
            PracticeWord target,
            List<PracticeWord> pool) {
        List<String> distractors = pool.stream()
                .filter(candidate -> candidate.id() != target.id())
                .map(PracticeWord::meaningVi)
                .filter(meaning -> !meaning.equals(target.meaningVi()))
                .distinct()
                .limit(3)
                .toList();

        List<String> options = new ArrayList<>(distractors);
        options.add(target.meaningVi());
        Collections.shuffle(options);
        int correctIndex = options.indexOf(target.meaningVi());

        String prompt = "Nghĩa tiếng Việt của từ 「%s」 (%s) là gì?".formatted(target.hanzi(), target.pinyin());
        return new PracticeRepository.QuestionDraft(
                "MULTIPLE_CHOICE",
                "RULE_BASED",
                target.id(),
                prompt,
                options,
                new PracticeRepository.AnswerKey(correctIndex, List.of(target.meaningVi())),
                null,
                OBJECTIVE_SCORE);
    }

    private PracticeRepository.QuestionDraft buildFillInBlank(PracticeWord word) {
        String blankSentence = word.exampleZh().replaceFirst(java.util.regex.Pattern.quote(word.hanzi()), "____");
        String hint = word.exampleVi() == null ? "" : " (Gợi ý: " + word.exampleVi() + ")";
        String prompt = "Điền từ thích hợp vào chỗ trống: " + blankSentence + hint;
        return new PracticeRepository.QuestionDraft(
                "FILL_IN_BLANK",
                "RULE_BASED",
                word.id(),
                prompt,
                null,
                new PracticeRepository.AnswerKey(null, List.of(word.hanzi())),
                null,
                OBJECTIVE_SCORE);
    }

    private PracticeRepository.QuestionDraft buildWritingQuestion(
            String levelCode,
            List<PracticeWord> targetWords) {
        var aiDraft = aiExerciseClient.isAvailable()
                ? aiExerciseClient.generateWritingPrompt(levelCode, targetWords)
                : java.util.Optional.<AiExerciseClient.WritingDraft>empty();

        if (aiDraft.isPresent()) {
            var draft = aiDraft.get();
            return new PracticeRepository.QuestionDraft(
                    "WRITING",
                    "AI",
                    targetWords.getFirst().id(),
                    draft.prompt(),
                    null,
                    null,
                    new PracticeRepository.WritingRubric(draft.criteria(), draft.targetWords()),
                    WRITING_SCORE);
        }

        List<String> hanziTargets = targetWords.stream().map(PracticeWord::hanzi).toList();
        String prompt = "Viết 2–3 câu tiếng Trung trình độ %s có sử dụng các từ: %s."
                .formatted(levelCode, String.join("、", hanziTargets));
        var rubric = new PracticeRepository.WritingRubric(
                List.of("Dùng đúng các từ vựng mục tiêu", "Câu rõ nghĩa, đúng trật tự từ cơ bản"),
                hanziTargets);
        return new PracticeRepository.QuestionDraft(
                "WRITING",
                "RULE_BASED",
                targetWords.getFirst().id(),
                prompt,
                null,
                null,
                rubric,
                WRITING_SCORE);
    }

    private static Grading gradeMultipleChoice(PracticeRepository.StoredQuestion question, String response) {
        int chosen;
        try {
            chosen = Integer.parseInt(response);
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đáp án trắc nghiệm phải là chỉ số lựa chọn.");
        }
        var key = question.answerKey();
        if (key == null || key.correctIndex() == null || question.options() == null
                || chosen < 0 || chosen >= question.options().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lựa chọn không hợp lệ.");
        }
        boolean correct = Objects.equals(chosen, key.correctIndex());
        String correctText = question.options().get(key.correctIndex());
        return new Grading(
                correct ? question.maxScore() : BigDecimal.ZERO,
                correct ? "Chính xác!" : "Chưa đúng. Đáp án đúng là: " + correctText,
                "RULE_BASED");
    }

    private static Grading gradeFillInBlank(PracticeRepository.StoredQuestion question, String response) {
        var accepted = question.answerKey() == null ? List.<String>of() : question.answerKey().accepted();
        boolean correct = accepted.stream().anyMatch(ans -> ans.equalsIgnoreCase(response));
        String expected = accepted.isEmpty() ? "" : accepted.getFirst();
        return new Grading(
                correct ? question.maxScore() : BigDecimal.ZERO,
                correct ? "Chính xác!" : "Chưa đúng. Đáp án gợi ý: " + expected,
                "RULE_BASED");
    }

    private Grading gradeWriting(String levelCode, PracticeRepository.StoredQuestion question, String response) {
        var criteria = question.rubric() == null ? List.<String>of() : question.rubric().criteria();
        var targets = question.rubric() == null ? List.<String>of() : question.rubric().targetWords();

        if (aiExerciseClient.isAvailable()) {
            var aiFeedback = aiExerciseClient.gradeWriting(levelCode, question.prompt(), criteria, response);
            if (aiFeedback.isPresent()) {
                return new Grading(aiFeedback.get().score(), aiFeedback.get().feedback(), "AI");
            }
        }

        // Rule-based fallback: verify usage of target words when AI is disabled/unavailable.
        if (targets.isEmpty()) {
            return new Grading(
                    BigDecimal.valueOf(5),
                    "Đã ghi nhận bài viết (AI đang tắt nên hệ thống chưa chấm chi tiết ngữ pháp).",
                    "RULE_BASED");
        }
        long matched = targets.stream().filter(response::contains).count();
        BigDecimal score = question.maxScore()
                .multiply(BigDecimal.valueOf(matched))
                .divide(BigDecimal.valueOf(targets.size()), 2, RoundingMode.HALF_UP);
        String feedback = "Bạn đã dùng %d/%d từ mục tiêu (%s). (Bật Gemini hoặc Ollama để nhận nhận xét ngữ pháp chi tiết từ AI.)"
                .formatted(matched, targets.size(), String.join("、", targets));
        return new Grading(score, feedback, "RULE_BASED");
    }

    private record Grading(BigDecimal score, String feedback, String gradedBy) { }

    public record QuestionView(
            String id,
            int position,
            String type,
            String source,
            String prompt,
            List<String> options,
            PracticeRepository.WritingRubric rubric,
            BigDecimal maxScore,
            PracticeRepository.AnswerView answer) { }

    public record SessionView(
            String id,
            String levelCode,
            String aiProvider,
            List<QuestionView> questions) { }

    public record AnswerResult(
            String questionId,
            String response,
            BigDecimal score,
            BigDecimal maxScore,
            String feedback,
            String gradedBy) { }
}
