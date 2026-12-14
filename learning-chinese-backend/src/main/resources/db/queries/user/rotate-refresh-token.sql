UPDATE user_refresh_tokens
SET refresh_token_hash = :newHash
WHERE refresh_token_hash = :oldHash AND expires_at > :now
