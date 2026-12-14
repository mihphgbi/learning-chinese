SELECT s.id AS session_id, s.level_id, l.code AS level_code, s.created_at, s.submitted_at,
       q.id AS question_id, q.position, q.type, q.source, q.vocabulary_id,
       q.prompt, q.options, q.answer_key, q.rubric, q.max_score,
       a.response AS answer_response, a.score AS answer_score, a.feedback AS answer_feedback
FROM practice_sessions AS s
JOIN user_levels AS l ON l.id = s.level_id
LEFT JOIN practice_questions AS q ON q.session_id = s.id
LEFT JOIN practice_answers AS a ON a.question_id = q.id
WHERE s.id = :sessionId AND s.user_id = :userId
ORDER BY q.position;
