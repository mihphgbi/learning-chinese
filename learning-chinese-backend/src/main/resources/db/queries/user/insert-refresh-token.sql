INSERT INTO user_refresh_tokens (id, user_id, refresh_token_hash, expires_at)
VALUES (:id, :userId, :tokenHash, :expiresAt)
