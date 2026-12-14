INSERT INTO app_users (id, display_name, provider, provider_subject, email, password_hash)
VALUES (:id, :name, 'system', :email, :email, :passwordHash)
