SELECT t.user_id, t.expires_at
FROM user_refresh_tokens t
JOIN app_users u ON u.id = t.user_id
WHERE t.refresh_token_hash = :tokenHash AND t.expires_at > :now AND u.password_hash IS NOT NULL
