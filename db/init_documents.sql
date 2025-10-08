-- Multi-tenant RAG Document management database schema
-- This file initializes the PostgreSQL database with tables for user authentication and document tracking

-- Create users table for NextAuth.js
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    email_verified TIMESTAMPTZ,
    image TEXT,
    password TEXT,                                  -- For credentials authentication
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create accounts table for NextAuth.js (OAuth providers)
CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    provider TEXT NOT NULL,
    provider_account_id TEXT NOT NULL,
    refresh_token TEXT,
    access_token TEXT,
    expires_at INTEGER,
    token_type TEXT,
    scope TEXT,
    id_token TEXT,
    session_state TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (provider, provider_account_id)
);

-- Create sessions table for NextAuth.js
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    session_token TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    expires TIMESTAMPTZ NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create verification tokens table for NextAuth.js
CREATE TABLE IF NOT EXISTS verificationtokens (
    identifier TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires TIMESTAMPTZ NOT NULL,
    UNIQUE (identifier, token)
);

-- Create documents table to track uploaded files (now with user ownership)
CREATE TABLE IF NOT EXISTS documents (
    id SERIAL PRIMARY KEY,
    file_id VARCHAR(64) UNIQUE NOT NULL,           -- SHA256 hash from your workflow
    file_name VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL,                -- pdf, docx, txt
    file_size INTEGER NOT NULL,                    -- File size in bytes
    file_path VARCHAR(1000) NOT NULL,              -- Local file storage path
    upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processing_status VARCHAR(50) DEFAULT 'uploaded', -- uploaded, processing, completed, failed
    chunks_created INTEGER DEFAULT 0,              -- Number of chunks created
    vector_count INTEGER DEFAULT 0,                -- Number of vectors stored in Qdrant
    error_message TEXT,                            -- Store any processing errors
    metadata JSONB,                                -- Additional metadata as JSON
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Multi-tenancy: Each document belongs to a user
    user_id TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_documents_file_id ON documents(file_id);
CREATE INDEX IF NOT EXISTS idx_documents_upload_time ON documents(upload_time);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);

-- Create document_chunks table to track individual chunks
CREATE TABLE IF NOT EXISTS document_chunks (
    id SERIAL PRIMARY KEY,
    file_id VARCHAR(64) NOT NULL,                  -- References documents.file_id
    chunk_index INTEGER NOT NULL,                  -- Order of chunk in document
    chunk_text TEXT NOT NULL,                      -- The actual chunk content
    chunk_context TEXT,                            -- Context from your LLM processing
    qdrant_point_id VARCHAR(100),                  -- Qdrant point ID for this chunk
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (file_id) REFERENCES documents(file_id) ON DELETE CASCADE
);

-- Create indexes for chunks
CREATE INDEX IF NOT EXISTS idx_chunks_file_id ON document_chunks(file_id);
CREATE INDEX IF NOT EXISTS idx_chunks_index ON document_chunks(chunk_index);

-- Create upload_sessions table to track upload progress
CREATE TABLE IF NOT EXISTS upload_sessions (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(100) UNIQUE NOT NULL,
    file_id VARCHAR(64),                           -- Links to documents.file_id
    status VARCHAR(50) DEFAULT 'started',          -- started, uploading, processing, completed, failed
    progress_percentage INTEGER DEFAULT 0,
    current_step VARCHAR(100),                     -- Current processing step
    error_details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (file_id) REFERENCES documents(file_id) ON DELETE SET NULL
);

-- Create indexes for upload sessions
CREATE INDEX IF NOT EXISTS idx_upload_sessions_session_id ON upload_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_upload_sessions_file_id ON upload_sessions(file_id);

-- Function to automatically update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for automatic timestamp updates
DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
CREATE TRIGGER update_documents_updated_at 
    BEFORE UPDATE ON documents 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_upload_sessions_updated_at ON upload_sessions;
CREATE TRIGGER update_upload_sessions_updated_at 
    BEFORE UPDATE ON upload_sessions 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert initial data or sample records if needed
-- (Uncomment below if you want sample data)
/*
INSERT INTO documents (file_id, file_name, file_type, file_size, file_path, processing_status) VALUES 
('sample123', 'example.pdf', 'pdf', 1024000, '/uploads/example.pdf', 'completed')
ON CONFLICT (file_id) DO NOTHING;
*/

-- ============================================
-- RFP ANALYSIS FEATURE TABLES
-- ============================================

-- Table to store RFP analysis batches
CREATE TABLE IF NOT EXISTS rfp_analysis_batches (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    batch_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'queued',              -- queued, processing, completed, failed
    total_questions INTEGER DEFAULT 25,
    completed_questions INTEGER DEFAULT 0,
    document_snapshot JSONB NOT NULL,                 -- Snapshot of documents at batch creation
    overall_summary TEXT,                             -- Generated summary of all documents
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    started_processing_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error_message TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for RFP batches
CREATE INDEX IF NOT EXISTS idx_rfp_batches_user_id ON rfp_analysis_batches(user_id);
CREATE INDEX IF NOT EXISTS idx_rfp_batches_status ON rfp_analysis_batches(status);
CREATE INDEX IF NOT EXISTS idx_rfp_batches_created_at ON rfp_analysis_batches(created_at);

-- Table to store predefined RFP analysis questions
CREATE TABLE IF NOT EXISTS rfp_analysis_questions (
    id SERIAL PRIMARY KEY,
    question_text TEXT NOT NULL,
    question_order INTEGER NOT NULL,                  -- Display order (1-25)
    category VARCHAR(100),                            -- Optional grouping
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for questions
CREATE INDEX IF NOT EXISTS idx_rfp_questions_order ON rfp_analysis_questions(question_order);
CREATE INDEX IF NOT EXISTS idx_rfp_questions_active ON rfp_analysis_questions(is_active);

-- Table to store answers generated for each batch
CREATE TABLE IF NOT EXISTS rfp_analysis_answers (
    id SERIAL PRIMARY KEY,
    batch_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    answer_text TEXT NOT NULL,
    documents_used INTEGER DEFAULT 0,
    confidence_score DECIMAL(3,2),                    -- Optional 0.00-1.00
    metadata JSONB,                                   -- Context chunks, sources, etc.
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (batch_id) REFERENCES rfp_analysis_batches(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES rfp_analysis_questions(id) ON DELETE CASCADE
);

-- Create indexes for answers
CREATE INDEX IF NOT EXISTS idx_rfp_answers_batch_id ON rfp_analysis_answers(batch_id);
CREATE INDEX IF NOT EXISTS idx_rfp_answers_question_id ON rfp_analysis_answers(question_id);

-- Trigger for automatic timestamp updates on rfp_analysis_batches
DROP TRIGGER IF EXISTS update_rfp_batches_updated_at ON rfp_analysis_batches;
CREATE TRIGGER update_rfp_batches_updated_at 
    BEFORE UPDATE ON rfp_analysis_batches 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Seed the 25 RFP analysis questions
INSERT INTO rfp_analysis_questions (question_text, question_order, category, is_active) VALUES
('What is the bid or request for proposal number?', 1, 'General Information', true),
('What is the due date and time in which the bid or proposal is due?', 2, 'General Information', true),
('How should questions be submitted?', 3, 'Submission Requirements', true),
('When is the award date for this bid or proposal?', 4, 'General Information', true),
('What information can you tell me about awardees?', 5, 'Award Information', true),
('What products, furniture, and specifications are requested in the bid or proposal? (includes original questions about products, furniture lists, and furniture specifications such as page references)', 6, 'Products & Services', true),
('Are any services requested in this bid or proposal?', 7, 'Products & Services', true),
('What is the term of this bid or proposal, including if the bid is won?', 8, 'Contract Terms', true),
('Is there any request for information on pricing or discounts in the bid or proposal?', 9, 'Financial', true),
('Are there any invoicing requirements?', 10, 'Financial', true),
('Is there any delivery or freight information in this bid or proposal?', 11, 'Logistics', true),
('Is there any information regarding purchasers?', 12, 'General Information', true),
('Is there any information regarding price updates in this bid or proposal?', 13, 'Financial', true),
('What are the payment terms in this bid or proposal?', 14, 'Financial', true),
('Is there any information regarding the use of credit cards in this bid or proposal?', 15, 'Financial', true),
('Is there any information regarding reporting in this bid or proposal?', 16, 'Compliance & Reporting', true),
('Are there any administrative or service fees mentioned in this bid or proposal, including non-administrative service fees?', 17, 'Financial', true),
('Are there any at-risk clauses in this bid or proposal?', 18, 'Legal & Risk', true),
('How should bids/proposals be submitted?', 19, 'Submission Requirements', true),
('How many projects are in the bid or proposal?', 20, 'General Information', true),
('Is there any information regarding the evaluation of products in this bid or proposal?', 21, 'Evaluation', true),
('Is there any information regarding warranty in this bid or proposal?', 22, 'Contract Terms', true),
('Is there any mention of an external procurement process in this bid or proposal?', 23, 'Process', true),
('What is the estimated revenue for this bid or proposal?', 24, 'Financial', true),
('What attachments are required for this bid or proposal?', 25, 'Submission Requirements', true)
ON CONFLICT DO NOTHING;

-- Grant permissions to n8n user
GRANT ALL PRIVILEGES ON TABLE documents TO pdfai;
GRANT ALL PRIVILEGES ON TABLE document_chunks TO pdfai;
GRANT ALL PRIVILEGES ON TABLE upload_sessions TO pdfai;
GRANT ALL PRIVILEGES ON TABLE rfp_analysis_batches TO pdfai;
GRANT ALL PRIVILEGES ON TABLE rfp_analysis_questions TO pdfai;
GRANT ALL PRIVILEGES ON TABLE rfp_analysis_answers TO pdfai;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO pdfai; 