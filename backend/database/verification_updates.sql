-- MatiMatch Verification System Database Updates
-- Run these commands to add verification functionality

-- 1. Update the existing id_verification table structure (if needed)
-- Note: Your existing table structure is already good, but here are some optional enhancements

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_id_verification_user_id ON id_verification(user_id);
CREATE INDEX IF NOT EXISTS idx_id_verification_status ON id_verification(verification_status);
CREATE INDEX IF NOT EXISTS idx_id_verification_created ON id_verification(created_at);
CREATE INDEX IF NOT EXISTS idx_id_verification_user_status ON id_verification(user_id, verification_status);

-- Add rejection reason column if it doesn't exist
ALTER TABLE id_verification 
ADD COLUMN IF NOT EXISTS rejection_reason TEXT NULL AFTER verification_date;

-- Add processing timestamps
ALTER TABLE id_verification 
ADD COLUMN IF NOT EXISTS processing_started_at TIMESTAMP NULL AFTER rejection_reason,
ADD COLUMN IF NOT EXISTS admin_notes TEXT NULL AFTER processing_started_at;

-- 2. Create professional verification table for service providers
CREATE TABLE IF NOT EXISTS professional_verification (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    document_type ENUM('resume', 'certification', 'portfolio', 'nbi_clearance', 'reference', 'business_permit') NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    document_path VARCHAR(500) NOT NULL,
    document_size INT NULL,
    mime_type VARCHAR(100) NULL,
    verification_status ENUM('pending', 'verified', 'rejected') DEFAULT 'pending',
    verified_at TIMESTAMP NULL,
    verified_by INT NULL,
    rejection_reason TEXT NULL,
    admin_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES users(user_id) ON DELETE SET NULL,
    
    INDEX idx_professional_verification_user_id (user_id),
    INDEX idx_professional_verification_status (verification_status),
    INDEX idx_professional_verification_type (document_type),
    INDEX idx_professional_verification_user_status (user_id, verification_status)
);

-- 3. Create verification audit log table
CREATE TABLE IF NOT EXISTS verification_audit_log (
    id INT PRIMARY KEY AUTO_INCREMENT,
    verification_id INT NOT NULL,
    action ENUM('submitted', 'approved', 'rejected', 'resubmitted', 'admin_note_added') NOT NULL,
    performed_by INT NOT NULL,
    previous_status VARCHAR(50) NULL,
    new_status VARCHAR(50) NULL,
    notes TEXT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (verification_id) REFERENCES id_verification(verification_id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(user_id) ON DELETE CASCADE,
    
    INDEX idx_verification_audit_verification_id (verification_id),
    INDEX idx_verification_audit_performed_by (performed_by),
    INDEX idx_verification_audit_created_at (created_at)
);

-- 4. Create verification settings table
CREATE TABLE IF NOT EXISTS verification_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT NULL,
    updated_by INT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (updated_by) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Insert default verification settings
INSERT INTO verification_settings (setting_key, setting_value, description) VALUES
('auto_approve_threshold', '0.85', 'Face match score threshold for automatic approval (0.0 to 1.0)'),
('auto_reject_threshold', '0.70', 'Face match score threshold for automatic rejection (below this value)'),
('max_verification_attempts', '3', 'Maximum number of verification attempts per user'),
('verification_expiry_days', '365', 'Number of days before verification expires and needs renewal'),
('required_documents_provider', '["id_document", "selfie", "professional_document"]', 'Required documents for service providers'),
('required_documents_seeker', '["id_document", "selfie"]', 'Required documents for service seekers'),
('enable_ocr', 'true', 'Enable OCR text extraction from ID documents'),
('enable_face_matching', 'true', 'Enable face matching between ID and selfie'),
('manual_review_enabled', 'true', 'Enable manual review for borderline cases')
ON DUPLICATE KEY UPDATE 
setting_value = VALUES(setting_value),
description = VALUES(description);

-- 5. Update users table to track verification tier
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS verification_tier ENUM('none', 'basic', 'standard', 'premium') DEFAULT 'none' AFTER verification_status,
ADD COLUMN IF NOT EXISTS verification_expires_at TIMESTAMP NULL AFTER verification_tier,
ADD COLUMN IF NOT EXISTS verification_attempts INT DEFAULT 0 AFTER verification_expires_at;

-- Add indexes for new user verification fields
CREATE INDEX IF NOT EXISTS idx_users_verification_tier ON users(verification_tier);
CREATE INDEX IF NOT EXISTS idx_users_verification_expires ON users(verification_expires_at);

-- 6. Create notification templates for verification
CREATE TABLE IF NOT EXISTS notification_templates (
    id INT PRIMARY KEY AUTO_INCREMENT,
    template_key VARCHAR(100) UNIQUE NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT NOT NULL,
    variables JSON NULL COMMENT 'Available template variables',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert verification notification templates
INSERT INTO notification_templates (template_key, subject, body_html, body_text, variables) VALUES
(
    'verification_submitted',
    'Verification Request Submitted - MatiMatch',
    '<h2>Verification Request Submitted</h2><p>Hi {{user_name}},</p><p>We have received your identity verification request. Our team will review your documents within 24-48 hours.</p><p>You will receive an email notification once the review is complete.</p><p>Thank you for using MatiMatch!</p>',
    'Hi {{user_name}}, We have received your identity verification request. Our team will review your documents within 24-48 hours. You will receive an email notification once the review is complete. Thank you for using MatiMatch!',
    '["user_name", "verification_id", "submitted_date"]'
),
(
    'verification_approved',
    'Identity Verification Approved - MatiMatch',
    '<h2>🎉 Verification Approved!</h2><p>Hi {{user_name}},</p><p>Great news! Your identity verification has been approved.</p><p>You now have access to:</p><ul><li>All premium features</li><li>Verified service providers</li><li>Higher booking priority</li><li>Trust badge on your profile</li></ul><p>Welcome to the verified MatiMatch community!</p>',
    'Hi {{user_name}}, Great news! Your identity verification has been approved. You now have access to all premium features, verified service providers, higher booking priority, and a trust badge on your profile. Welcome to the verified MatiMatch community!',
    '["user_name", "verification_id", "approved_date", "benefits"]'
),
(
    'verification_rejected',
    'Verification Request Requires Attention - MatiMatch',
    '<h2>Verification Update Required</h2><p>Hi {{user_name}},</p><p>We were unable to verify your identity with the documents provided.</p><p><strong>Reason:</strong> {{rejection_reason}}</p><p>Please submit new documents with better quality images. You can retry verification in 24 hours.</p><p>Tips for better verification:</p><ul><li>Ensure all text on your ID is clearly readable</li><li>Take photos in good lighting</li><li>Avoid glare and shadows</li><li>Make sure your face is clearly visible in the selfie</li></ul>',
    'Hi {{user_name}}, We were unable to verify your identity with the documents provided. Reason: {{rejection_reason}}. Please submit new documents with better quality images. You can retry verification in 24 hours.',
    '["user_name", "verification_id", "rejection_reason", "rejected_date", "retry_date"]'
)
ON DUPLICATE KEY UPDATE 
subject = VALUES(subject),
body_html = VALUES(body_html),
body_text = VALUES(body_text),
variables = VALUES(variables);

-- 7. Create verification statistics view for admin dashboard
CREATE OR REPLACE VIEW verification_statistics AS
SELECT
    COUNT(*) as total_verifications,
    SUM(CASE WHEN verification_status = 'pending' THEN 1 ELSE 0 END) as pending_count,
    SUM(CASE WHEN verification_status = 'verified' THEN 1 ELSE 0 END) as verified_count,
    SUM(CASE WHEN verification_status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
    AVG(face_match_score) as avg_face_match_score,
    COUNT(DISTINCT user_id) as unique_users_submitted,
    AVG(TIMESTAMPDIFF(HOUR, created_at, COALESCE(verification_date, NOW()))) as avg_processing_time_hours,
    DATE(created_at) as date_submitted
FROM id_verification
WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
GROUP BY DATE(created_at)
ORDER BY date_submitted DESC;

-- 8. Create indexes for better performance on large datasets
CREATE INDEX IF NOT EXISTS idx_id_verification_compound ON id_verification(verification_status, created_at, user_id);
CREATE INDEX IF NOT EXISTS idx_users_compound_verification ON users(user_type, verification_status, created_at);

-- 9. Add triggers for audit logging (optional)
DELIMITER $$

CREATE TRIGGER IF NOT EXISTS tr_verification_status_change
    AFTER UPDATE ON id_verification
    FOR EACH ROW
BEGIN
    IF OLD.verification_status != NEW.verification_status THEN
        INSERT INTO verification_audit_log 
        (verification_id, action, performed_by, previous_status, new_status, notes) 
        VALUES 
        (NEW.verification_id, 
         CASE 
            WHEN NEW.verification_status = 'verified' THEN 'approved'
            WHEN NEW.verification_status = 'rejected' THEN 'rejected'
            ELSE 'updated'
         END,
         COALESCE(NEW.verified_by, 0), 
         OLD.verification_status, 
         NEW.verification_status,
         CONCAT('Status changed from ', OLD.verification_status, ' to ', NEW.verification_status)
        );
    END IF;
END$$

DELIMITER ;

-- 10. Sample data for testing (optional - remove in production)
-- This creates some test verification records for development

/*
INSERT INTO id_verification (user_id, id_type, id_number, id_image_path, selfie_image_path, ocr_extracted_text, face_match_score, verification_status, created_at) VALUES
(1, 'National_ID', 'TEST123456789', '/uploads/ids/test_id_1.jpg', '/uploads/selfies/test_selfie_1.jpg', 'NATIONAL ID\nTEST USER 1\nTEST123456789', 0.92, 'verified', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'Driver_License', 'DL987654321', '/uploads/ids/test_id_2.jpg', '/uploads/selfies/test_selfie_2.jpg', 'DRIVERS LICENSE\nTEST USER 2\nDL987654321', 0.88, 'pending', DATE_SUB(NOW(), INTERVAL 2 HOURS)),
(3, 'Passport', 'P123456789', '/uploads/ids/test_id_3.jpg', '/uploads/selfies/test_selfie_3.jpg', 'PASSPORT\nTEST USER 3\nP123456789', 0.65, 'rejected', DATE_SUB(NOW(), INTERVAL 3 HOURS));
*/

-- Verification complete message
SELECT 'Verification system database update completed successfully!' as message;