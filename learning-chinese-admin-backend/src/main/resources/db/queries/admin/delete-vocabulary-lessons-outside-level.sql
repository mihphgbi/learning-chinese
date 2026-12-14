DELETE FROM lesson_vocabulary
WHERE vocabulary_id = :id AND (:levelId IS NULL OR hsk_level_id <> :levelId);
