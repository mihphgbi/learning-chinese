CREATE TABLE app_users (
    id CHAR(36) PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_credentials (
    user_id CHAR(36) PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    CONSTRAINT uq_password_credentials_email UNIQUE (email),
    CONSTRAINT fk_password_credentials_user FOREIGN KEY (user_id)
        REFERENCES app_users (id) ON DELETE CASCADE
);

CREATE TABLE oauth_identities (
    provider VARCHAR(16) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    user_id CHAR(36) NOT NULL,
    email VARCHAR(254),
    PRIMARY KEY (provider, provider_subject),
    CONSTRAINT fk_oauth_identities_user FOREIGN KEY (user_id)
        REFERENCES app_users (id) ON DELETE CASCADE,
    CONSTRAINT chk_oauth_provider CHECK (provider IN ('google', 'facebook', 'apple'))
);

CREATE INDEX idx_oauth_identities_user ON oauth_identities (user_id);
