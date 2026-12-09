SELECT u.id, u.display_name, l.id AS level_id, l.code AS level_code
FROM app_users u
LEFT JOIN user_levels l ON l.id = u.level_id
WHERE u.provider = ? AND u.provider_subject = ?
