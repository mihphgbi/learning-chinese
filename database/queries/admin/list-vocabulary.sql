SELECT v.id, v.hanzi, v.pinyin, v.meaning_vi, v.part_of_speech, v.level_id, l.code AS level_code, v.status
FROM vocabulary v
LEFT JOIN user_levels l ON l.id = v.level_id
ORDER BY v.id DESC
LIMIT ? OFFSET ?
