SELECT v.id, v.hanzi, v.pinyin, v.meaning_vi, v.part_of_speech, v.level_id, l.code AS level_code, v.status,
       lesson.id AS lesson_id, lesson.title AS lesson_title,
       example.text_zh AS example_zh, example.translation_vi AS example_vi
FROM vocabulary v
LEFT JOIN user_levels l ON l.id = v.level_id
LEFT JOIN lessons AS lesson ON lesson.id = v.lesson_id AND lesson.hsk_level_id = v.level_id
LEFT JOIN sentences AS example ON example.id = COALESCE(v.example_sentence_id, (
    SELECT MIN(published.id)
    FROM sentence_vocabulary AS link
    JOIN sentences AS published ON published.id = link.sentence_id AND published.status = 'PUBLISHED'
    WHERE link.vocabulary_id = v.id
))
ORDER BY v.id DESC
LIMIT ? OFFSET ?
