UPDATE vocabulary
SET lesson_id = CASE
        WHEN :changeLesson THEN :lessonId
        WHEN level_id = :levelId THEN lesson_id
        ELSE NULL
    END,
    part_of_speech = :partOfSpeech,
    level_id = :levelId
WHERE id = :id
