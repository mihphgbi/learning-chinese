SELECT u.id, u.display_name
FROM oauth_identities i
JOIN app_users u ON u.id = i.user_id
WHERE i.provider = ? AND i.provider_subject = ?
