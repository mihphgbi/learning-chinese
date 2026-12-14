DELETE FROM user_refresh_tokens WHERE expires_at <= :now
