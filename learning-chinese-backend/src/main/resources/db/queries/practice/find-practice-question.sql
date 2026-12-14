SELECT q.id, q.session_id, q.type, q.source, q.prompt, q.options, q.answer_key, q.rubric, q.max_score
FROM practice_questions AS q
JOIN practice_sessions AS s ON s.id = q.session_id
WHERE q.id = :questionId AND s.id = :sessionId AND s.user_id = :userId;
