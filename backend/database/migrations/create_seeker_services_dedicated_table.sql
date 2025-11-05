-- =============================================
-- DEDICATED SEEKER SERVICES TABLE
-- Creates a separate table for seeker service offerings
-- Similar to service_listings but specifically for seekers
-- =============================================

USE matimatch;

-- Create dedicated seeker_services table
CREATE TABLE IF NOT EXISTS seeker_services (
    service_id INT PRIMARY KEY AUTO_INCREMENT,
    seeker_id INT NOT NULL,
    category_id INT NOT NULL,
    subcategory_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,

    -- Pricing
    price_type ENUM('fixed', 'hourly', 'negotiable') DEFAULT 'fixed',
    base_price DECIMAL(10,2),
    min_price DECIMAL(10,2),
    max_price DECIMAL(10,2),

    -- Service Details
    estimated_duration DECIMAL(4,2),
    duration_unit ENUM('hours', 'days', 'weeks') DEFAULT 'hours',
    service_location ENUM('provider_location', 'client_location', 'both', 'remote', 'custom') DEFAULT 'provider_location',
    custom_location VARCHAR(255),
    availability TEXT,

    -- Skills and Portfolio
    skills_required JSON,
    images JSON, -- Array of image URLs for portfolio/proof

    -- Status and Metrics
    is_active BOOLEAN DEFAULT TRUE,
    views_count INT DEFAULT 0,
    inquiries_count INT DEFAULT 0,
    bookings_count INT DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- Foreign Keys
    FOREIGN KEY (seeker_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES service_categories(category_id),
    FOREIGN KEY (subcategory_id) REFERENCES service_subcategories(subcategory_id),

    -- Indexes for better performance
    INDEX idx_seeker_services (seeker_id),
    INDEX idx_category_services (category_id),
    INDEX idx_subcategory_services (subcategory_id),
    INDEX idx_active_services (is_active),
    INDEX idx_created_at (created_at),
    INDEX idx_seeker_services_search (title, description),
    INDEX idx_seeker_services_price (price_type, base_price, min_price, max_price),
    INDEX idx_service_location (service_location)
);

-- Add some sample comments for clarity
ALTER TABLE seeker_services COMMENT = 'Table for storing service offerings posted by seekers';

-- Create indexes for full-text search (MySQL specific)
-- ALTER TABLE seeker_services ADD FULLTEXT(title, description);

-- Optional: Add trigger to update updated_at timestamp
-- This is already handled by ON UPDATE CURRENT_TIMESTAMP but can be customized if needed

-- Display table structure
DESCRIBE seeker_services;