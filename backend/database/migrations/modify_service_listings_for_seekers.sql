-- =============================================
-- MODIFY SERVICE_LISTINGS TABLE FOR SEEKER SERVICES
-- Adds fields to support both provider listings and seeker services
-- =============================================

USE matimatch;

-- Add new columns to service_listings table
ALTER TABLE service_listings
ADD COLUMN listing_type ENUM('provider_listing', 'seeker_service') DEFAULT 'provider_listing' AFTER provider_id,
ADD COLUMN category_id INT AFTER subcategory_id,
ADD COLUMN duration_unit ENUM('hours', 'days', 'weeks') DEFAULT 'hours' AFTER estimated_duration,
ADD COLUMN custom_location VARCHAR(255) AFTER service_location,
ADD COLUMN availability TEXT AFTER custom_location,
ADD COLUMN skills_required JSON AFTER availability;

-- Update service_location enum to include 'custom' option
ALTER TABLE service_listings
MODIFY COLUMN service_location ENUM('provider_location', 'client_location', 'both', 'remote', 'custom') DEFAULT 'both';

-- Add foreign key for category_id
ALTER TABLE service_listings
ADD FOREIGN KEY (category_id) REFERENCES service_categories(category_id);

-- Add indexes for better performance
CREATE INDEX idx_listing_type ON service_listings(listing_type);
CREATE INDEX idx_listing_category ON service_listings(category_id);

-- Update existing records to have proper category_id
UPDATE service_listings sl
JOIN service_subcategories ss ON sl.subcategory_id = ss.subcategory_id
SET sl.category_id = ss.category_id
WHERE sl.category_id IS NULL;