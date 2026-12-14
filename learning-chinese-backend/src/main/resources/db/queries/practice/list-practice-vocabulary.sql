SELECT words.id, words.hanzi, words.pinyin, words.meaning_vi, words.part_of_speech,
       example.text_zh AS example_zh, example.translation_vi AS example_vi
FROM vocabulary AS words
LEFT JOIN sentences AS example ON example.id = COALESCE(words.example_sentence_id, (
    SELECT MIN(published.id)
    FROM sentence_vocabulary AS link
    JOIN sentences AS published ON published.id = link.sentence_id AND published.status = 'PUBLISHED'
    WHERE link.vocabulary_id = words.id
)) AND example.status = 'PUBLISHED'
WHERE words.level_id = :levelId AND words.status = 'PUBLISHED'
ORDER BY words.id;
