UPDATE practice_answers
SET response = :response, score = :score, feedback = :feedback, answered_at = CURRENT_TIMESTAMP
WHERE question_id = :questionId;
