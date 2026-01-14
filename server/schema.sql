CREATE DATABASE healing_village_db;
USE healing_village_db;

-- 1. Admin Table
CREATE TABLE admin (
                       id INT AUTO_INCREMENT PRIMARY KEY,
                       username VARCHAR(50) NOT NULL UNIQUE,
                       password_hash VARCHAR(255) NOT NULL,
                       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Map Markers Table (Includes the Analytics Field)
-- indexing click_count makes fetching "Top Locations" O(1) speed for sorting
CREATE TABLE map_markers (
                             id INT AUTO_INCREMENT PRIMARY KEY,
                             name VARCHAR(100) NOT NULL,
                             icon_type ENUM('tree', 'gazebo', 'hall', 'building') NOT NULL,
                             poem_excerpt TEXT,
                             description TEXT,
                             coord_x DECIMAL(10, 2) NOT NULL, -- X position (%) or px
                             coord_y DECIMAL(10, 2) NOT NULL, -- Y position (%) or px
                             click_count INT DEFAULT 0,       -- The Analytics Field
                             INDEX (click_count)
);

-- 3. Gallery Images Table
CREATE TABLE gallery_images (
                                id INT AUTO_INCREMENT PRIMARY KEY,
                                marker_id INT NOT NULL,
                                image_path VARCHAR(255) NOT NULL,
                                FOREIGN KEY (marker_id) REFERENCES map_markers(id) ON DELETE CASCADE
);

-- 4. Create a default admin user (Password: 'admin123' - strictly for dev)
-- In production, you would hash this password using bcrypt.
INSERT INTO admin (username, password_hash) VALUES ('admin', 'admin123');