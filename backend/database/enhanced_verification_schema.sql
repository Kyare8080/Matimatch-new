-- =============================================
-- ENHANCED VERIFICATION SYSTEM FOR MATIMATCH
-- Document Upload During User Registration
-- =============================================

-- Drop existing verification tables if they exist
DROP TABLE IF EXISTS verification_audit_log;
DROP TABLE IF EXISTS professional_verification;
DROP TABLE IF EXISTS document_uploads;

-- =============================================
-- 1. ENHANCED USER VERIFICATION TABLE
-- =============================================

-- Modify the existing id_verifications table to support registration-time uploads
ALTER TABLE id_verifications
ADD COLUMN IF NOT EXISTS registration_step BOOLEAN DEFAULT TRUE COMMENT 'True if submitted during registration',
ADD COLUMN IF NOT EXISTS ocr_extracted_text JSON COMMENT 'Text extracted from ID using OCR',
ADD COLUMN IF NOT EXISTS face_match_score DECIMAL(4,3) COMMENT 'OpenCV face matching score (0.000-1.000)',
ADD COLUMN IF NOT EXISTS ocr_confidence_score DECIMAL(4,3) COMMENT 'OCR text extraction confidence',
ADD COLUMN IF NOT EXISTS processing_notes TEXT COMMENT 'Admin processing notes',
ADD COLUMN IF NOT EXISTS auto_verified BOOLEAN DEFAULT FALSE COMMENT 'True if auto-approved by AI',
ADD COLUMN IF NOT EXISTS requires_manual_review BOOLEAN DEFAULT TRUE COMMENT 'Requires human review';

-- =============================================
-- 2. DOCUMENT UPLOADS TABLE (Universal)
-- =============================================

CREATE TABLE document_uploads (
    upload_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    upload_session VARCHAR(100) NOT NULL COMMENT 'Groups documents uploaded together',

    -- Document Classification
    document_category ENUM('identity', 'professional', 'supporting') NOT NULL,
    document_type VARCHAR(100) NOT NULL COMMENT 'Specific document type',
    document_purpose ENUM('registration', 'verification_renewal', 'additional_proof') DEFAULT 'registration',

    -- File Information
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_hash VARCHAR(64) COMMENT 'SHA-256 hash for duplicate detection',

    -- Processing Status
    upload_status ENUM('uploaded', 'processing', 'processed', 'failed') DEFAULT 'uploaded',
    verification_status ENUM('pending', 'approved', 'rejected', 'requires_resubmission') DEFAULT 'pending',

    -- AI Processing Results
    ocr_extracted_text JSON COMMENT 'Text extracted via OCR',
    ocr_confidence DECIMAL(4,3) COMMENT 'OCR confidence score',
    face_detection_data JSON COMMENT 'Face detection results from OpenCV',
    document_quality_score DECIMAL(4,3) COMMENT 'Image quality assessment',

    -- Verification Results
    verified_by INT COMMENT 'Admin who verified this document',
    verified_at TIMESTAMP NULL,
    rejection_reason TEXT,
    admin_notes TEXT,

    -- Metadata
    uploaded_during_registration BOOLEAN DEFAULT TRUE,
    is_primary_document BOOLEAN DEFAULT FALSE COMMENT 'Main verification document',
    expires_at DATE COMMENT 'Document expiration date if applicable',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES users(user_id) ON DELETE SET NULL,

    INDEX idx_document_user (user_id),
    INDEX idx_document_session (upload_session),
    INDEX idx_document_category (document_category),
    INDEX idx_document_type (document_type),
    INDEX idx_document_status (verification_status),
    INDEX idx_document_registration (uploaded_during_registration),
    INDEX idx_document_hash (file_hash)
);

-- =============================================
-- 3. VERIFICATION REQUIREMENTS BY USER TYPE
-- =============================================

CREATE TABLE verification_requirements (
    requirement_id INT PRIMARY KEY AUTO_INCREMENT,
    user_type ENUM('service_seeker', 'service_provider') NOT NULL,
    document_category VARCHAR(50) NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    is_required BOOLEAN DEFAULT TRUE,
    is_primary BOOLEAN DEFAULT FALSE COMMENT 'Primary identification document',
    display_order INT DEFAULT 0,

    -- Validation Rules
    max_file_size_mb INT DEFAULT 10,
    allowed_formats JSON DEFAULT ('["jpg", "jpeg", "png", "pdf"]'),
    description TEXT,
    instructions TEXT COMMENT 'Instructions for users',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_requirement (user_type, document_category, document_type),
    INDEX idx_requirement_user_type (user_type),
    INDEX idx_requirement_category (document_category)
);

-- Insert verification requirements for Service Seekers
INSERT INTO verification_requirements (user_type, document_category, document_type, is_required, is_primary, display_order, description, instructions) VALUES
-- Service Seeker Requirements (Basic)
('service_seeker', 'identity', 'government_id', TRUE, TRUE, 1, 'Valid Government-Issued ID', 'Upload clear photos of front and back of your government ID (National ID, Driver\'s License, Passport, etc.)'),
('service_seeker', 'identity', 'selfie_with_id', TRUE, TRUE, 2, 'Selfie with ID', 'Take a selfie holding your ID next to your face. Ensure both your face and ID are clearly visible'),
('service_seeker', 'supporting', 'proof_of_address', FALSE, FALSE, 3, 'Proof of Address (Optional)', 'Recent utility bill, bank statement, or barangay certificate showing your current address');

-- Insert verification requirements for Service Providers
INSERT INTO verification_requirements (user_type, document_category, document_type, is_required, is_primary, display_order, description, instructions) VALUES
-- Service Provider Requirements (Enhanced)
('service_provider', 'identity', 'government_id', TRUE, TRUE, 1, 'Valid Government-Issued ID', 'Upload clear photos of front and back of your government ID'),
('service_provider', 'identity', 'selfie_with_id', TRUE, TRUE, 2, 'Selfie with ID', 'Take a selfie holding your ID next to your face'),
('service_provider', 'professional', 'resume_cv', TRUE, FALSE, 3, 'Resume/CV', 'Upload your current resume or curriculum vitae'),
('service_provider', 'professional', 'skills_certificates', FALSE, FALSE, 4, 'Skills Certificates (Optional)', 'Upload any relevant certifications, licenses, or training certificates'),
('service_provider', 'professional', 'portfolio_samples', FALSE, FALSE, 5, 'Portfolio/Work Samples (Optional)', 'Upload examples of your previous work or portfolio'),
('service_provider', 'professional', 'nbi_clearance', FALSE, FALSE, 6, 'NBI Clearance (Optional)', 'National Bureau of Investigation clearance for additional trust'),
('service_provider', 'professional', 'business_permit', FALSE, FALSE, 7, 'Business Permit (Optional)', 'If you have a registered business, upload your business permit'),
('service_provider', 'supporting', 'references', FALSE, FALSE, 8, 'Character References (Optional)', 'Contact information or letters from previous clients or employers'),
('service_provider', 'supporting', 'proof_of_address', FALSE, FALSE, 9, 'Proof of Address', 'Recent utility bill or barangay certificate');

-- =============================================
-- 4. VERIFICATION SESSIONS (Track Registration Progress)
-- =============================================

CREATE TABLE verification_sessions (
    session_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_token VARCHAR(100) UNIQUE NOT NULL,
    user_type ENUM('service_seeker', 'service_provider') NOT NULL,

    -- Session Progress
    current_step INT DEFAULT 1,
    total_steps INT NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    completion_percentage DECIMAL(5,2) DEFAULT 0.00,

    -- Document Upload Progress
    required_documents_uploaded INT DEFAULT 0,
    total_required_documents INT NOT NULL,
    optional_documents_uploaded INT DEFAULT 0,

    -- Session Status
    status ENUM('in_progress', 'submitted', 'under_review', 'approved', 'rejected') DEFAULT 'in_progress',
    expires_at TIMESTAMP NOT NULL,

    -- Verification Results (after AI processing)
    overall_confidence_score DECIMAL(4,3) COMMENT 'Combined AI confidence score',
    face_match_score DECIMAL(4,3) COMMENT 'Face matching score',
    document_quality_score DECIMAL(4,3) COMMENT 'Average document quality',
    auto_approval_eligible BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    submitted_at TIMESTAMP NULL,

    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_session_user (user_id),
    INDEX idx_session_token (session_token),
    INDEX idx_session_status (status),
    INDEX idx_session_expires (expires_at)
);

-- =============================================
-- 5. AI PROCESSING RESULTS TABLE
-- =============================================

CREATE TABLE ai_processing_results (
    result_id INT PRIMARY KEY AUTO_INCREMENT,
    document_upload_id INT NOT NULL,
    processing_type ENUM('ocr', 'face_detection', 'face_matching', 'document_classification', 'quality_assessment') NOT NULL,

    -- Processing Details
    processor_version VARCHAR(50) COMMENT 'AI model/library version used',
    confidence_score DECIMAL(4,3),
    processing_time_ms INT COMMENT 'Processing time in milliseconds',

    -- Results Data (JSON format for flexibility)
    raw_results JSON COMMENT 'Raw AI processing results',
    processed_data JSON COMMENT 'Cleaned/processed results',
    detected_issues JSON COMMENT 'Any issues or flags detected',

    -- Status
    processing_status ENUM('success', 'failed', 'partial') DEFAULT 'success',
    error_message TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (document_upload_id) REFERENCES document_uploads(upload_id) ON DELETE CASCADE,
    INDEX idx_ai_results_document (document_upload_id),
    INDEX idx_ai_results_type (processing_type),
    INDEX idx_ai_results_status (processing_status)
);

-- =============================================
-- 6. VERIFICATION AUDIT LOG
-- =============================================

CREATE TABLE verification_audit_log (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_id INT,
    document_upload_id INT,

    action_type ENUM('session_created', 'document_uploaded', 'ai_processed', 'manual_review', 'approved', 'rejected', 'resubmitted') NOT NULL,
    performed_by INT COMMENT 'User ID of who performed the action (NULL for system actions)',

    -- Action Details
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    notes TEXT,
    metadata JSON COMMENT 'Additional action metadata',

    -- Request Information
    ip_address VARCHAR(45),
    user_agent TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES verification_sessions(session_id) ON DELETE SET NULL,
    FOREIGN KEY (document_upload_id) REFERENCES document_uploads(upload_id) ON DELETE SET NULL,
    FOREIGN KEY (performed_by) REFERENCES users(user_id) ON DELETE SET NULL,

    INDEX idx_audit_user (user_id),
    INDEX idx_audit_session (session_id),
    INDEX idx_audit_document (document_upload_id),
    INDEX idx_audit_action (action_type),
    INDEX idx_audit_date (created_at)
);

-- =============================================
-- 7. VERIFICATION SETTINGS
-- =============================================

CREATE TABLE verification_settings (
    setting_id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    data_type ENUM('string', 'integer', 'float', 'boolean', 'json') DEFAULT 'string',
    category VARCHAR(50) DEFAULT 'general',
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE COMMENT 'Can be accessed by frontend',

    updated_by INT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (updated_by) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_settings_category (category),
    INDEX idx_settings_public (is_public)
);

-- Insert default verification settings
INSERT INTO verification_settings (setting_key, setting_value, data_type, category, description, is_public) VALUES
-- AI Processing Settings
('ocr_confidence_threshold', '0.70', 'float', 'ai_processing', 'Minimum OCR confidence score for auto-approval', FALSE),
('face_match_threshold_auto_approve', '0.85', 'float', 'ai_processing', 'Face match score for automatic approval', FALSE),
('face_match_threshold_auto_reject', '0.60', 'float', 'ai_processing', 'Face match score for automatic rejection', FALSE),
('document_quality_threshold', '0.75', 'float', 'ai_processing', 'Minimum document quality score', FALSE),

-- File Upload Settings
('max_file_size_mb', '10', 'integer', 'file_upload', 'Maximum file size in megabytes', TRUE),
('allowed_image_formats', '["jpg", "jpeg", "png"]', 'json', 'file_upload', 'Allowed image file formats', TRUE),
('allowed_document_formats', '["pdf", "jpg", "jpeg", "png"]', 'json', 'file_upload', 'Allowed document file formats', TRUE),
('max_files_per_session', '10', 'integer', 'file_upload', 'Maximum files per verification session', TRUE),

-- Session Settings
('session_expiry_hours', '24', 'integer', 'session', 'Hours before verification session expires', TRUE),
('max_verification_attempts', '3', 'integer', 'session', 'Maximum verification attempts per user', FALSE),
('verification_cooldown_hours', '24', 'integer', 'session', 'Hours to wait between verification attempts after rejection', FALSE),

-- Review Settings
('auto_approval_enabled', 'true', 'boolean', 'review', 'Enable automatic approval for high-confidence verifications', FALSE),
('manual_review_required', 'true', 'boolean', 'review', 'Require manual review for all verifications', FALSE),
('review_queue_priority', '["service_provider", "service_seeker"]', 'json', 'review', 'Priority order for manual review queue', FALSE);

-- =============================================
-- 8. USEFUL VIEWS FOR VERIFICATION MANAGEMENT
-- =============================================

-- View for verification dashboard
CREATE VIEW v_verification_dashboard AS
SELECT
    vs.session_id,
    vs.user_id,
    CONCAT(up.first_name, ' ', up.last_name) AS full_name,
    u.email,
    u.user_type,
    vs.status AS session_status,
    vs.completion_percentage,
    vs.overall_confidence_score,
    vs.face_match_score,
    vs.auto_approval_eligible,
    vs.created_at AS session_created,
    vs.submitted_at,
    COUNT(du.upload_id) AS total_documents,
    SUM(CASE WHEN du.verification_status = 'approved' THEN 1 ELSE 0 END) AS approved_documents,
    SUM(CASE WHEN du.verification_status = 'rejected' THEN 1 ELSE 0 END) AS rejected_documents,
    SUM(CASE WHEN du.verification_status = 'pending' THEN 1 ELSE 0 END) AS pending_documents
FROM verification_sessions vs
JOIN users u ON vs.user_id = u.user_id
JOIN user_profiles up ON u.user_id = up.user_id
LEFT JOIN document_uploads du ON vs.session_id = du.upload_session
GROUP BY vs.session_id, vs.user_id, up.first_name, up.last_name, u.email, u.user_type,
         vs.status, vs.completion_percentage, vs.overall_confidence_score, vs.face_match_score,
         vs.auto_approval_eligible, vs.created_at, vs.submitted_at;

-- View for verification requirements by user type
CREATE VIEW v_verification_requirements AS
SELECT
    vr.user_type,
    vr.document_category,
    vr.document_type,
    vr.is_required,
    vr.is_primary,
    vr.display_order,
    vr.max_file_size_mb,
    vr.allowed_formats,
    vr.description,
    vr.instructions
FROM verification_requirements vr
WHERE vr.is_required = TRUE OR vr.is_primary = TRUE
ORDER BY vr.user_type, vr.display_order;

-- View for admin verification queue
CREATE VIEW v_verification_queue AS
SELECT
    vs.session_id,
    vs.user_id,
    CONCAT(up.first_name, ' ', up.last_name) AS applicant_name,
    u.email,
    u.user_type,
    vs.status,
    vs.submitted_at,
    vs.overall_confidence_score,
    vs.face_match_score,
    vs.auto_approval_eligible,
    COUNT(du.upload_id) AS document_count,
    CASE
        WHEN vs.overall_confidence_score >= 0.85 AND vs.auto_approval_eligible THEN 'HIGH'
        WHEN vs.overall_confidence_score >= 0.75 THEN 'MEDIUM'
        ELSE 'LOW'
    END AS priority_level,
    TIMESTAMPDIFF(HOUR, vs.submitted_at, NOW()) AS hours_in_queue
FROM verification_sessions vs
JOIN users u ON vs.user_id = u.user_id
JOIN user_profiles up ON u.user_id = up.user_id
LEFT JOIN document_uploads du ON vs.session_id = du.upload_session
WHERE vs.status = 'under_review'
GROUP BY vs.session_id, vs.user_id, up.first_name, up.last_name, u.email, u.user_type,
         vs.status, vs.submitted_at, vs.overall_confidence_score, vs.face_match_score, vs.auto_approval_eligible
ORDER BY
    CASE
        WHEN vs.auto_approval_eligible THEN 1
        WHEN vs.overall_confidence_score >= 0.75 THEN 2
        ELSE 3
    END,
    vs.submitted_at ASC;

-- =============================================
-- 9. TRIGGERS FOR AUTOMATION
-- =============================================

DELIMITER $$

-- Trigger to update session progress when documents are uploaded
CREATE TRIGGER tr_update_session_progress
    AFTER INSERT ON document_uploads
    FOR EACH ROW
BEGIN
    DECLARE required_count INT DEFAULT 0;
    DECLARE uploaded_count INT DEFAULT 0;
    DECLARE user_type_val ENUM('service_seeker', 'service_provider');

    -- Get user type
    SELECT u.user_type INTO user_type_val
    FROM users u
    WHERE u.user_id = NEW.user_id;

    -- Count required documents for this user type
    SELECT COUNT(*) INTO required_count
    FROM verification_requirements vr
    WHERE vr.user_type = user_type_val AND vr.is_required = TRUE;

    -- Count uploaded required documents in this session
    SELECT COUNT(*) INTO uploaded_count
    FROM document_uploads du
    JOIN verification_requirements vr ON du.document_type = vr.document_type
    WHERE du.upload_session = NEW.upload_session
    AND du.user_id = NEW.user_id
    AND vr.user_type = user_type_val
    AND vr.is_required = TRUE;

    -- Update session progress
    UPDATE verification_sessions
    SET required_documents_uploaded = uploaded_count,
        completion_percentage = (uploaded_count / required_count) * 100,
        updated_at = CURRENT_TIMESTAMP
    WHERE session_token = NEW.upload_session;

END$$

-- Trigger to create audit log entries
CREATE TRIGGER tr_document_upload_audit
    AFTER INSERT ON document_uploads
    FOR EACH ROW
BEGIN
    INSERT INTO verification_audit_log (user_id, session_id, document_upload_id, action_type, notes)
    VALUES (NEW.user_id,
            (SELECT session_id FROM verification_sessions WHERE session_token = NEW.upload_session LIMIT 1),
            NEW.upload_id,
            'document_uploaded',
            CONCAT('Document uploaded: ', NEW.document_type));
END$$

DELIMITER ;

SELECT 'Enhanced verification system created successfully!' AS status,
       'Ready for OCR/OpenCV integration and registration-time document upload!' AS message;