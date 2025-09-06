-- database-schema.sql
-- VORTEM Scalable Data Lake Database Schema

-- Core Tables
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(255),
    subscription_tier VARCHAR(50) DEFAULT 'basic',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    surname VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    position VARCHAR(100),
    role VARCHAR(50) DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Authentication System
CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Data Lake Core Tables
CREATE TABLE data_sources (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'sop', 'video', 'document', 'sensor', 'log'
    description TEXT,
    config JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE raw_data (
    id SERIAL PRIMARY KEY,
    source_id INTEGER REFERENCES data_sources(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    metadata JSONB,
    processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE processed_data (
    id SERIAL PRIMARY KEY,
    raw_data_id INTEGER REFERENCES raw_data(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    processing_type VARCHAR(50), -- 'clean', 'transform', 'enrich', 'aggregate'
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SOP Specific Tables
CREATE TABLE sop_templates (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    content TEXT NOT NULL,
    plantuml_template TEXT,
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sop_instances (
    id SERIAL PRIMARY KEY,
    template_id INTEGER REFERENCES sop_templates(id) ON DELETE CASCADE,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    plantuml_code TEXT,
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'pending_review', 'approved', 'archived'
    version INTEGER DEFAULT 1,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sop_approvals (
    id SERIAL PRIMARY KEY,
    sop_instance_id INTEGER REFERENCES sop_instances(id) ON DELETE CASCADE,
    approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    comments TEXT,
    status VARCHAR(50) NOT NULL, -- 'approved', 'rejected', 'changes_requested'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Media Management
CREATE TABLE media_files (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    original_name VARCHAR(255) NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL, -- 'image', 'video', 'document'
    file_size BIGINT,
    metadata JSONB,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sop_media (
    id SERIAL PRIMARY KEY,
    sop_instance_id INTEGER REFERENCES sop_instances(id) ON DELETE CASCADE,
    media_file_id INTEGER REFERENCES media_files(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Video Processing Pipeline
CREATE TABLE video_jobs (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    sop_instance_id INTEGER REFERENCES sop_instances(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    input_data JSONB,
    output_data JSONB,
    error_message TEXT,
    progress INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Analytics Tables
CREATE TABLE document_views (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    document_id INTEGER, -- Could reference various document types
    document_type VARCHAR(50), -- 'sop', 'manual', 'policy'
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_spent INTEGER, -- in seconds
    completed BOOLEAN DEFAULT FALSE
);

CREATE TABLE video_views (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    video_id INTEGER, -- Could reference various video types
    video_type VARCHAR(50), -- 'sop_video', 'training'
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    time_watched INTEGER, -- in seconds
    completed BOOLEAN DEFAULT FALSE
);

-- Data Lake Analytics
CREATE TABLE data_metrics (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    metric_type VARCHAR(100) NOT NULL,
    metric_value NUMERIC NOT NULL,
    dimension JSONB,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_raw_data_source ON raw_data(source_id);
CREATE INDEX idx_raw_data_processed ON raw_data(processed);
CREATE INDEX idx_sop_instances_company ON sop_instances(company_id);
CREATE INDEX idx_sop_instances_status ON sop_instances(status);
CREATE INDEX idx_video_jobs_status ON video_jobs(status);
CREATE INDEX idx_users_company ON users(company_id);
CREATE INDEX idx_users_email ON users(email);

-- Views for common queries
CREATE VIEW user_progress_view AS
SELECT 
    u.id as user_id,
    u.name,
    u.surname,
    u.department,
    COUNT(DISTINCT dv.document_id) as documents_viewed,
    COUNT(DISTINCT vv.video_id) as videos_viewed,
    MAX(COALESCE(dv.viewed_at, vv.viewed_at)) as last_activity,
    CASE 
        WHEN COUNT(DISTINCT dv.document_id) > 0 AND COUNT(DISTINCT vv.video_id) > 0 THEN 'complete'
        WHEN COUNT(DISTINCT dv.document_id) > 0 OR COUNT(DISTINCT vv.video_id) > 0 THEN 'in progress'
        ELSE 'not started'
    END as status
FROM users u
LEFT JOIN document_views dv ON u.id = dv.user_id AND dv.completed = TRUE
LEFT JOIN video_views vv ON u.id = vv.user_id AND vv.completed = TRUE
GROUP BY u.id;

CREATE VIEW company_stats_view AS
SELECT 
    c.id as company_id,
    c.name as company_name,
    COUNT(DISTINCT u.id) as total_employees,
    ROUND(100.0 * COUNT(DISTINCT CASE WHEN dv.user_id IS NOT NULL THEN u.id END) / COUNT(DISTINCT u.id), 1) as documents_viewed_percent,
    ROUND(100.0 * COUNT(DISTINCT CASE WHEN vv.user_id IS NOT NULL THEN u.id END) / COUNT(DISTINCT u.id), 1) as videos_viewed_percent,
    ROUND(100.0 * COUNT(DISTINCT CASE WHEN dv.user_id IS NOT NULL AND vv.user_id IS NOT NULL THEN u.id END) / COUNT(DISTINCT u.id), 1) as completion_rate
FROM companies c
LEFT JOIN users u ON c.id = u.company_id
LEFT JOIN document_views dv ON u.id = dv.user_id AND dv.completed = TRUE
LEFT JOIN video_views vv ON u.id = vv.user_id AND vv.completed = TRUE
GROUP BY c.id;