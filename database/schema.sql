CREATE TABLE user_levels (
    id SMALLINT PRIMARY KEY,
    code VARCHAR(16) NOT NULL,
    sort_order SMALLINT NOT NULL,
    CONSTRAINT uq_user_levels_code UNIQUE (code),
    CONSTRAINT uq_user_levels_sort_order UNIQUE (sort_order)
);

CREATE TABLE app_users (
    id CHAR(36) PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    provider VARCHAR(16) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    email VARCHAR(254),
    password_hash VARCHAR(255),
    level_id SMALLINT,
    CONSTRAINT uq_app_users_identity UNIQUE (provider, provider_subject),
    CONSTRAINT fk_app_users_level FOREIGN KEY (level_id) REFERENCES user_levels (id),
    CONSTRAINT chk_app_users_auth CHECK (
        (provider = 'system' AND email IS NOT NULL AND password_hash IS NOT NULL AND provider_subject = email)
        OR (provider IN ('google', 'facebook', 'apple') AND password_hash IS NULL)
    )
);

CREATE TABLE SPRING_SESSION (
    PRIMARY_ID CHAR(36) PRIMARY KEY,
    SESSION_ID CHAR(36) NOT NULL,
    CREATION_TIME BIGINT NOT NULL,
    LAST_ACCESS_TIME BIGINT NOT NULL,
    MAX_INACTIVE_INTERVAL INT NOT NULL,
    EXPIRY_TIME BIGINT NOT NULL,
    PRINCIPAL_NAME VARCHAR(100),
    CONSTRAINT uq_spring_session_id UNIQUE (SESSION_ID)
);

CREATE INDEX idx_spring_session_expiry ON SPRING_SESSION (EXPIRY_TIME);
CREATE INDEX idx_spring_session_principal ON SPRING_SESSION (PRINCIPAL_NAME);

CREATE TABLE SPRING_SESSION_ATTRIBUTES (
    SESSION_PRIMARY_ID CHAR(36) NOT NULL,
    ATTRIBUTE_NAME VARCHAR(200) NOT NULL,
    ATTRIBUTE_BYTES BLOB NOT NULL,
    PRIMARY KEY (SESSION_PRIMARY_ID, ATTRIBUTE_NAME),
    CONSTRAINT fk_spring_session_attributes_session FOREIGN KEY (SESSION_PRIMARY_ID)
        REFERENCES SPRING_SESSION (PRIMARY_ID) ON DELETE CASCADE
);

CREATE TABLE admin_users (
    id CHAR(36) PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_admin_users_email UNIQUE (email)
);

CREATE TABLE ADMIN_SPRING_SESSION (
    PRIMARY_ID CHAR(36) PRIMARY KEY,
    SESSION_ID CHAR(36) NOT NULL,
    CREATION_TIME BIGINT NOT NULL,
    LAST_ACCESS_TIME BIGINT NOT NULL,
    MAX_INACTIVE_INTERVAL INT NOT NULL,
    EXPIRY_TIME BIGINT NOT NULL,
    PRINCIPAL_NAME VARCHAR(100),
    CONSTRAINT uq_admin_spring_session_id UNIQUE (SESSION_ID)
);

CREATE INDEX idx_admin_spring_session_expiry ON ADMIN_SPRING_SESSION (EXPIRY_TIME);
CREATE INDEX idx_admin_spring_session_principal ON ADMIN_SPRING_SESSION (PRINCIPAL_NAME);

CREATE TABLE ADMIN_SPRING_SESSION_ATTRIBUTES (
    SESSION_PRIMARY_ID CHAR(36) NOT NULL,
    ATTRIBUTE_NAME VARCHAR(200) NOT NULL,
    ATTRIBUTE_BYTES BLOB NOT NULL,
    PRIMARY KEY (SESSION_PRIMARY_ID, ATTRIBUTE_NAME),
    CONSTRAINT fk_admin_spring_session_attributes_session FOREIGN KEY (SESSION_PRIMARY_ID)
        REFERENCES ADMIN_SPRING_SESSION (PRIMARY_ID) ON DELETE CASCADE
);

CREATE TABLE vocabulary (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    level_id SMALLINT NOT NULL,
    hanzi VARCHAR(100) NOT NULL,
    pinyin VARCHAR(255) NOT NULL,
    meaning_vi TEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
    CONSTRAINT fk_vocabulary_level FOREIGN KEY (level_id) REFERENCES user_levels (id),
    CONSTRAINT chk_vocabulary_status CHECK (status IN ('DRAFT', 'PUBLISHED'))
);

CREATE INDEX idx_vocabulary_level_status ON vocabulary (level_id, status);

CREATE TABLE sentences (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    text_zh TEXT NOT NULL,
    translation_vi TEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
    CONSTRAINT chk_sentences_status CHECK (status IN ('DRAFT', 'PUBLISHED'))
);

CREATE TABLE sentence_vocabulary (
    sentence_id BIGINT NOT NULL,
    vocabulary_id BIGINT NOT NULL,
    -- Unicode code point offsets: zero-based start, exclusive end.
    start_index INT NOT NULL,
    end_index INT NOT NULL,
    PRIMARY KEY (sentence_id, vocabulary_id, start_index),
    CONSTRAINT fk_sentence_vocabulary_sentence FOREIGN KEY (sentence_id)
        REFERENCES sentences (id) ON DELETE CASCADE,
    CONSTRAINT fk_sentence_vocabulary_word FOREIGN KEY (vocabulary_id)
        REFERENCES vocabulary (id) ON DELETE CASCADE,
    CONSTRAINT chk_sentence_vocabulary_range CHECK (start_index >= 0 AND end_index > start_index)
);

CREATE INDEX idx_sentence_vocabulary_word ON sentence_vocabulary (vocabulary_id, sentence_id);

CREATE TABLE practice_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    level_id SMALLINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMP NULL,
    CONSTRAINT fk_practice_sessions_user FOREIGN KEY (user_id) REFERENCES app_users (id),
    CONSTRAINT fk_practice_sessions_level FOREIGN KEY (level_id) REFERENCES user_levels (id),
    CONSTRAINT chk_practice_sessions_dates CHECK (submitted_at >= created_at)
);

CREATE INDEX idx_practice_sessions_user_created ON practice_sessions (user_id, created_at);

CREATE TABLE practice_questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT NOT NULL,
    position INT NOT NULL,
    type VARCHAR(20) NOT NULL,
    source VARCHAR(16) NOT NULL,
    vocabulary_id BIGINT,
    prompt TEXT NOT NULL,
    options JSON,
    answer_key JSON,
    rubric JSON,
    max_score DECIMAL(7, 2) NOT NULL,
    CONSTRAINT uq_practice_questions_position UNIQUE (session_id, position),
    CONSTRAINT fk_practice_questions_session FOREIGN KEY (session_id)
        REFERENCES practice_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_practice_questions_word FOREIGN KEY (vocabulary_id)
        REFERENCES vocabulary (id) ON DELETE SET NULL,
    CONSTRAINT chk_practice_questions_position CHECK (position > 0),
    CONSTRAINT chk_practice_questions_source CHECK (source IN ('RULE_BASED', 'AI')),
    CONSTRAINT chk_practice_questions_payload CHECK (
        (type = 'FILL_IN_BLANK' AND answer_key IS NOT NULL)
        OR (type = 'MULTIPLE_CHOICE' AND options IS NOT NULL AND answer_key IS NOT NULL)
        OR (type = 'WRITING' AND options IS NULL AND rubric IS NOT NULL)
    ),
    CONSTRAINT chk_practice_questions_max_score CHECK (max_score > 0)
);

CREATE TABLE practice_answers (
    question_id BIGINT PRIMARY KEY,
    response TEXT NOT NULL,
    score DECIMAL(7, 2),
    feedback TEXT,
    answered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_practice_answers_question FOREIGN KEY (question_id)
        REFERENCES practice_questions (id) ON DELETE CASCADE,
    CONSTRAINT chk_practice_answers_score CHECK (score >= 0)
);
