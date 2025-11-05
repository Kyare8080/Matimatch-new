-- Create job_posts table for service providers to post job opportunities
CREATE TABLE IF NOT EXISTS job_posts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    provider_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category_id INT NOT NULL,
    subcategory_id INT NULL,
    budget_min DECIMAL(10,2) NULL,
    budget_max DECIMAL(10,2) NULL,
    budget_type ENUM('fixed', 'hourly', 'negotiable') DEFAULT 'fixed',
    location VARCHAR(255) NULL,
    job_type ENUM('one-time', 'ongoing') DEFAULT 'one-time',
    urgency ENUM('urgent', 'normal', 'flexible') DEFAULT 'normal',
    skills_required TEXT NULL,
    experience_level ENUM('any', 'entry', 'intermediate', 'expert') DEFAULT 'any',
    deadline DATE NULL,
    start_date DATE NULL,
    expiry_type ENUM('date', 'manual') DEFAULT 'date',
    expiry_date DATE NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (provider_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES service_categories(category_id) ON DELETE RESTRICT,
    FOREIGN KEY (subcategory_id) REFERENCES service_subcategories(subcategory_id) ON DELETE SET NULL,
    
    INDEX idx_provider_id (provider_id),
    INDEX idx_category_id (category_id),
    INDEX idx_subcategory_id (subcategory_id),
    INDEX idx_is_active (is_active),
    INDEX idx_created_at (created_at),
    INDEX idx_expiry_date (expiry_date),
    INDEX idx_budget_range (budget_min, budget_max),
    INDEX idx_location (location),
    INDEX idx_urgency (urgency)
);

-- Create job_applications table for service seekers to apply to jobs
CREATE TABLE IF NOT EXISTS job_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    job_post_id INT NOT NULL,
    seeker_id INT NOT NULL,
    cover_letter TEXT,
    proposed_budget DECIMAL(10,2) NULL,
    proposed_timeline VARCHAR(255) NULL,
    status ENUM('pending', 'accepted', 'rejected', 'withdrawn') DEFAULT 'pending',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (job_post_id) REFERENCES job_posts(id) ON DELETE CASCADE,
    FOREIGN KEY (seeker_id) REFERENCES users(user_id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_application (job_post_id, seeker_id),
    INDEX idx_job_post_id (job_post_id),
    INDEX idx_seeker_id (seeker_id),
    INDEX idx_status (status),
    INDEX idx_applied_at (applied_at)
);

-- Create job_post_views table to track job post views
CREATE TABLE IF NOT EXISTS job_post_views (
    id INT PRIMARY KEY AUTO_INCREMENT,
    job_post_id INT NOT NULL,
    viewer_id INT NULL, -- Can be NULL for anonymous views
    viewer_ip VARCHAR(45) NULL,
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (job_post_id) REFERENCES job_posts(id) ON DELETE CASCADE,
    FOREIGN KEY (viewer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    
    INDEX idx_job_post_id (job_post_id),
    INDEX idx_viewer_id (viewer_id),
    INDEX idx_viewed_at (viewed_at)
);

-- Create job_post_favorites table for service seekers to save favorite jobs
CREATE TABLE IF NOT EXISTS job_post_favorites (
    id INT PRIMARY KEY AUTO_INCREMENT,
    job_post_id INT NOT NULL,
    seeker_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (job_post_id) REFERENCES job_posts(id) ON DELETE CASCADE,
    FOREIGN KEY (seeker_id) REFERENCES users(user_id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_favorite (job_post_id, seeker_id),
    INDEX idx_job_post_id (job_post_id),
    INDEX idx_seeker_id (seeker_id)
);