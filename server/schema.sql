-- Run this inside your selected database (e.g. u536304891_swaraj_saarthi)
-- Note: The Node.js server also creates this table automatically on startup.

CREATE TABLE IF NOT EXISTS registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  membership_id VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  dob DATE NOT NULL,
  gender ENUM('Female', 'Male', 'Other', 'Prefer not to say') NOT NULL,
  blood_group VARCHAR(10) NULL DEFAULT NULL,
  mobile VARCHAR(10) NOT NULL UNIQUE,
  aadhaar_no VARCHAR(12) NULL,
  address VARCHAR(300) NOT NULL,
  area VARCHAR(120) NOT NULL,
  taluka VARCHAR(120) NOT NULL,
  district VARCHAR(120) NOT NULL,
  state VARCHAR(80) NOT NULL DEFAULT 'Maharashtra',
  pin VARCHAR(6) NOT NULL,
  role VARCHAR(60) NULL DEFAULT NULL, -- post code from shared/posts.js, assigned by an admin
  role_district VARCHAR(120) NULL DEFAULT NULL,
  role_area VARCHAR(120) NULL DEFAULT NULL,
  photo LONGTEXT NOT NULL,
  consent BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_district (district),
  INDEX idx_taluka (taluka),
  INDEX idx_role (role),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Session secret and admin password hash, filled in by the server on first start
CREATE TABLE IF NOT EXISTS admin_settings (
  name VARCHAR(40) PRIMARY KEY,
  value VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
