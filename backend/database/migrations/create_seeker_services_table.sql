-- =============================================
-- SEEKER SERVICES TABLE MIGRATION
-- Creates table for service seekers to offer their services
-- =============================================

USE matimatch;

-- Create seeker_services table for seekers to offer their services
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
    estimated_duration INT, -- in hours/days
    duration_unit ENUM('hours', 'days', 'weeks') DEFAULT 'hours',
    service_location ENUM('provider_location', 'client_location', 'both', 'remote', 'custom') DEFAULT 'provider_location',
    custom_location VARCHAR(255),
    availability TEXT,
    skills_required JSON, -- Array of skills

    -- Status and Metrics
    is_active BOOLEAN DEFAULT TRUE,
    views_count INT DEFAULT 0,
    inquiries_count INT DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (seeker_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES service_categories(category_id),
    FOREIGN KEY (subcategory_id) REFERENCES service_subcategories(subcategory_id),

    INDEX idx_seeker_services (seeker_id),
    INDEX idx_category_services (category_id),
    INDEX idx_subcategory_services (subcategory_id),
    INDEX idx_active_services (is_active),
    INDEX idx_created_at (created_at)
);

-- Create index for better search performance
CREATE INDEX idx_seeker_services_search ON seeker_services(title, description);
CREATE INDEX idx_seeker_services_price ON seeker_services(price_type, base_price, min_price, max_price);