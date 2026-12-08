SELECT u.id, u.display_name, p.password_hash
FROM password_credentials p
JOIN app_users u ON u.id = p.user_id
WHERE p.email = ?
