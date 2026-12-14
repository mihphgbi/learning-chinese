SELECT lesson.id AS lesson_id, lesson.title AS lesson_title
FROM lessons AS lesson
WHERE lesson.hsk_level_id = :levelId
    AND (lesson.title <> 'Từ vựng tổng hợp' OR EXISTS (
        SELECT 1 FROM vocabulary AS word
        WHERE word.lesson_id = lesson.id AND word.level_id = lesson.hsk_level_id
            AND word.status = 'PUBLISHED'
    ))
ORDER BY lesson.id;
