CREATE TABLE IF NOT EXISTS site_settings (
                                             setting_key VARCHAR(50) PRIMARY KEY,
                                             setting_value VARCHAR(255) NOT NULL
);

-- Set the default map to your existing one
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES ('map_bg', '/base_map.jpeg');