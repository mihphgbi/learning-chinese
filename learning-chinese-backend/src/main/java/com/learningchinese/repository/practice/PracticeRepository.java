package com.learningchinese.repository.practice;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import com.learningchinese.model.practice.PracticeWord;
import com.learningchinese.config.SqlQueries;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Repository
public class PracticeRepository {

    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() { };

    private final JdbcClient jdbc;
    private final ObjectMapper objectMapper;

    PracticeRepository(JdbcClient jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    public List<PracticeWord> listVocabularyForLevel(int levelId) {
        return jdbc.sql(SqlQueries.readSql("practice/list-practice-vocabulary.sql"))
                .param("levelId", levelId)
                .query((row, index) -> new PracticeWord(
                        row.getLong("id"),
                        row.getString("hanzi"),
                        row.getString("pinyin"),
                        row.getString("meaning_vi"),
                        row.getString("part_of_speech"),
                        row.getString("example_zh"),
                        row.getString("example_vi")))
                .list();
    }

    @Transactional
    public long createSession(String userId, int levelId, List<QuestionDraft> drafts) {
        var sessionKeys = new GeneratedKeyHolder();
        jdbc.sql(SqlQueries.readSql("practice/insert-practice-session.sql"))
                .param("userId", userId)
                .param("levelId", levelId)
                .update(sessionKeys);
        long sessionId = extractGeneratedId(sessionKeys);

        for (int i = 0; i < drafts.size(); i++) {
            var draft = drafts.get(i);
            jdbc.sql(SqlQueries.readSql("practice/insert-practice-question.sql"))
                    .param("sessionId", sessionId)
                    .param("position", i + 1)
                    .param("type", draft.type())
                    .param("source", draft.source())
                    .param("vocabularyId", draft.vocabularyId(), Types.BIGINT)
                    .param("prompt", draft.prompt())
                    .param("options", toJsonOrNull(draft.options()), Types.VARCHAR)
                    .param("answerKey", toJsonOrNull(draft.answerKey()), Types.VARCHAR)
                    .param("rubric", toJsonOrNull(draft.rubric()), Types.VARCHAR)
                    .param("maxScore", draft.maxScore())
                    .update();
        }
        return sessionId;
    }

    public Optional<SessionRecord> findSession(String userId, long sessionId) {
        return jdbc.sql(SqlQueries.readSql("practice/find-practice-session.sql"))
                .param("sessionId", sessionId)
                .param("userId", userId)
                .query(this::readSession);
    }

    public Optional<StoredQuestion> findQuestion(String userId, long sessionId, long questionId) {
        return jdbc.sql(SqlQueries.readSql("practice/find-practice-question.sql"))
                .param("questionId", questionId)
                .param("sessionId", sessionId)
                .param("userId", userId)
                .query((row, index) -> new StoredQuestion(
                        row.getLong("id"),
                        row.getLong("session_id"),
                        row.getString("type"),
                        row.getString("source"),
                        row.getString("prompt"),
                        fromJson(row.getString("options"), STRING_LIST),
                        fromJson(row.getString("answer_key"), AnswerKey.class),
                        fromJson(row.getString("rubric"), WritingRubric.class),
                        row.getBigDecimal("max_score")))
                .optional();
    }

    @Transactional
    public void saveAnswer(long questionId, String response, BigDecimal score, String feedback) {
        int updated = jdbc.sql(SqlQueries.readSql("practice/update-practice-answer.sql"))
                .param("questionId", questionId)
                .param("response", response)
                .param("score", score)
                .param("feedback", feedback)
                .update();
        if (updated == 0) {
            jdbc.sql(SqlQueries.readSql("practice/insert-practice-answer.sql"))
                    .param("questionId", questionId)
                    .param("response", response)
                    .param("score", score)
                    .param("feedback", feedback)
                    .update();
        }
    }

    private Optional<SessionRecord> readSession(ResultSet rows) throws SQLException {
        if (!rows.next()) {
            return Optional.empty();
        }
        long sessionId = rows.getLong("session_id");
        String levelCode = rows.getString("level_code");
        List<SessionQuestionRecord> questions = new ArrayList<>();
        do {
            long questionId = rows.getLong("question_id");
            if (!rows.wasNull()) {
                String answerResponse = rows.getString("answer_response");
                AnswerView answer = answerResponse == null
                        ? null
                        : new AnswerView(answerResponse, rows.getBigDecimal("answer_score"),
                                rows.getString("answer_feedback"));
                questions.add(new SessionQuestionRecord(
                        questionId,
                        rows.getInt("position"),
                        rows.getString("type"),
                        rows.getString("source"),
                        rows.getString("prompt"),
                        fromJson(rows.getString("options"), STRING_LIST),
                        fromJson(rows.getString("rubric"), WritingRubric.class),
                        rows.getBigDecimal("max_score"),
                        answer));
            }
        } while (rows.next());
        return Optional.of(new SessionRecord(sessionId, levelCode, questions));
    }

    private static long extractGeneratedId(GeneratedKeyHolder holder) {
        var keys = holder.getKeys();
        if (keys != null) {
            for (String candidate : List.of("id", "ID", "GENERATED_KEY")) {
                if (keys.get(candidate) instanceof Number number) {
                    return number.longValue();
                }
            }
            if (keys.size() == 1 && keys.values().iterator().next() instanceof Number number) {
                return number.longValue();
            }
        }
        Number key = holder.getKey();
        if (key == null) {
            throw new IllegalStateException("Expected generated session id");
        }
        return key.longValue();
    }

    private String toJsonOrNull(Object value) {
        return value == null ? null : objectMapper.writeValueAsString(value);
    }

    private <T> T fromJson(String raw, Class<T> type) {
        String json = unwrapJson(raw);
        return json == null ? null : objectMapper.readValue(json, type);
    }

    private <T> T fromJson(String raw, TypeReference<T> type) {
        String json = unwrapJson(raw);
        return json == null ? null : objectMapper.readValue(json, type);
    }

    private static String unwrapJson(String raw) {
        if (raw == null || raw.isBlank() || "null".equals(raw)) {
            return null;
        }
        // H2 MODE=MySQL may return JSON column values wrapped as a quoted JSON literal.
        if (raw.length() >= 2 && raw.startsWith("\"") && raw.endsWith("\"")) {
            return raw.substring(1, raw.length() - 1)
                    .replace("\\\"", "\"")
                    .replace("\\\\", "\\");
        }
        return raw;
    }

    public record AnswerKey(Integer correctIndex, List<String> accepted) { }

    public record WritingRubric(List<String> criteria, List<String> targetWords) { }

    public record QuestionDraft(
            String type,
            String source,
            Long vocabularyId,
            String prompt,
            List<String> options,
            AnswerKey answerKey,
            WritingRubric rubric,
            BigDecimal maxScore) { }

    public record StoredQuestion(
            long id,
            long sessionId,
            String type,
            String source,
            String prompt,
            List<String> options,
            AnswerKey answerKey,
            WritingRubric rubric,
            BigDecimal maxScore) { }

    public record AnswerView(String response, BigDecimal score, String feedback) { }

    public record SessionQuestionRecord(
            long id,
            int position,
            String type,
            String source,
            String prompt,
            List<String> options,
            WritingRubric rubric,
            BigDecimal maxScore,
            AnswerView answer) { }

    public record SessionRecord(long id, String levelCode, List<SessionQuestionRecord> questions) { }
}
