INSERT INTO practice_questions (
    session_id, position, type, source, vocabulary_id,
    prompt, options, answer_key, rubric, max_score
)
VALUES (
    :sessionId, :position, :type, :source, :vocabularyId,
    :prompt, :options, :answerKey, :rubric, :maxScore
);
