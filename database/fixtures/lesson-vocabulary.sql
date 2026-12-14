INSERT INTO lessons (hsk_level_id, title)
VALUES (1, 'Chào hỏi'), (1, 'Gia đình'), (1, 'Ở trường'), (2, 'Thời gian');

INSERT INTO vocabulary (level_id, lesson_id, hanzi, pinyin, meaning_vi, part_of_speech, status)
VALUES (1, (SELECT id FROM lessons WHERE hsk_level_id = 1 AND title = 'Chào hỏi'),
        '你好', 'nǐ hǎo', 'xin chào', 'Cụm từ', 'PUBLISHED'),
       (1, (SELECT id FROM lessons WHERE hsk_level_id = 1 AND title = 'Chào hỏi'),
        '谢谢', 'xiè xie', 'cảm ơn', NULL, 'PUBLISHED'),
       (1, (SELECT id FROM lessons WHERE hsk_level_id = 1 AND title = 'Chào hỏi'),
        '再见', 'zài jiàn', 'tạm biệt', 'Cụm từ', 'DRAFT'),
       (1, (SELECT id FROM lessons WHERE hsk_level_id = 1 AND title = 'Gia đình'),
        '妈妈', 'māma', 'mẹ', 'Danh từ', 'PUBLISHED'),
       (2, (SELECT id FROM lessons WHERE hsk_level_id = 2 AND title = 'Thời gian'),
        '已经', 'yǐ jīng', 'đã', 'Phó từ', 'PUBLISHED'),
       (1, NULL, '练习', 'liàn xí', 'luyện tập', NULL, 'PUBLISHED');

INSERT INTO lessons (hsk_level_id, title)
VALUES (1, 'Ôn tập chào hỏi');

INSERT INTO lesson_vocabulary (lesson_id, vocabulary_id, hsk_level_id)
SELECT lesson.id, word.id, lesson.hsk_level_id
FROM lessons AS lesson
JOIN vocabulary AS word ON word.level_id = lesson.hsk_level_id
WHERE lesson.title = 'Ôn tập chào hỏi' AND word.hanzi IN ('你好', '再见');

INSERT INTO sentences (text_zh, translation_vi, status)
VALUES ('你好，我叫小明。', 'Xin chào, tôi tên là Tiểu Minh.', 'PUBLISHED'),
       ('你好，欢迎来我家。', 'Xin chào, mời bạn đến nhà tôi.', 'PUBLISHED'),
       ('谢谢你帮我。', 'Cảm ơn bạn đã giúp tôi.', 'DRAFT');

INSERT INTO sentence_vocabulary (sentence_id, vocabulary_id, start_index, end_index)
SELECT s.id, v.id, 0, 2 FROM sentences s
JOIN vocabulary v ON v.hanzi = SUBSTRING(s.text_zh, 1, 2);
