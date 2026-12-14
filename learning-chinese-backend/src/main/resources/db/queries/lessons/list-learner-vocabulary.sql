SELECT lesson.title AS lesson_title,
       words.id, words.hanzi, words.pinyin, words.meaning_vi, words.part_of_speech,
       example.text_zh AS example_zh, example.translation_vi AS example_vi
FROM lessons AS lesson
LEFT JOIN vocabulary AS words ON words.level_id = lesson.hsk_level_id
    AND words.status = 'PUBLISHED'
    AND (words.lesson_id = lesson.id OR EXISTS (
        SELECT 1 FROM lesson_vocabulary AS occurrence
        WHERE occurrence.lesson_id = lesson.id AND occurrence.vocabulary_id = words.id
    ))
LEFT JOIN sentences AS example ON example.id = COALESCE(words.example_sentence_id, (
    SELECT MIN(published.id)
    FROM sentence_vocabulary AS link
    JOIN sentences AS published ON published.id = link.sentence_id AND published.status = 'PUBLISHED'
    WHERE link.vocabulary_id = words.id
)) AND example.status = 'PUBLISHED'
WHERE lesson.hsk_level_id = :levelId AND lesson.id = :lessonId
ORDER BY words.id;
