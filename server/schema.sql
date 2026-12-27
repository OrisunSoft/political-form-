-- Run this inside your selected database (e.g. u536304891_swaraj_saarthi)
-- Note: The Node.js server also creates this table automatically on startup.

CREATE TABLE IF NOT EXISTS registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  membership_id VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  dob DATE NOT NULL,
  gender ENUM('Female', 'Male', 'Other', 'Prefer not to say') NOT NULL,
  mobile VARCHAR(10) NOT NULL UNIQUE,
  aadhaar_no VARCHAR(12) NULL,
  address VARCHAR(300) NOT NULL,
  area VARCHAR(120) NOT NULL,
  taluka VARCHAR(120) NOT NULL,
  district VARCHAR(120) NOT NULL,
  state VARCHAR(80) NOT NULL DEFAULT 'Maharashtra',
  pin VARCHAR(6) NOT NULL,
  role ENUM('Member', 'Volunteer', 'Booth worker', 'Supporter') NOT NULL DEFAULT 'Member',
  photo LONGTEXT NOT NULL,
  consent BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_district (district),
  INDEX idx_taluka (taluka),
  INDEX idx_role (role),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
