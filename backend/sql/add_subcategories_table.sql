-- Add user_profile_subcategories table for storing subcategory preferences

CREATE TABLE IF NOT EXISTS user_profile_subcategories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    profile_id INT NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    subcategory_name VARCHAR(200) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE,
    INDEX idx_profile_category (profile_id, category_name),
    INDEX idx_subcategory (subcategory_name)
);

-- Add some sample data if needed (you can remove this section if not needed)
-- This is just for testing purposes
INSERT IGNORE INTO user_profile_subcategories (profile_id, category_name, subcategory_name)
SELECT 1, 'Home Services', 'Plumbing Repair' 
WHERE EXISTS (SELECT 1 FROM user_profiles WHERE profile_id = 1);

INSERT IGNORE INTO user_profile_subcategories (profile_id, category_name, subcategory_name)
SELECT 1, 'Home Services', 'Electrical Wiring & Repair'
WHERE EXISTS (SELECT 1 FROM user_profiles WHERE profile_id = 1);