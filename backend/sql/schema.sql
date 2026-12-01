CREATE DATABASE IF NOT EXISTS hallmate CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE hallmate;

CREATE TABLE IF NOT EXISTS halls (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  UNIQUE KEY uq_halls_name (name)
);

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('Student','Hall Authority','Maintenance Staff','Admin') NOT NULL,
  hall_id INT UNSIGNED NULL,
  status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
  phone VARCHAR(20) NOT NULL DEFAULT '',
  designation VARCHAR(100) NOT NULL DEFAULT '',
  profile_picture VARCHAR(255) NULL,
  last_active DATETIME NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  reset_token_hash CHAR(64) NULL,
  reset_token_expires DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_status (role, status),
  KEY idx_users_created (created_at),
  CONSTRAINT fk_users_hall FOREIGN KEY (hall_id) REFERENCES halls(id) ON DELETE SET NULL
);

-- =====================================================
-- STUDENT PROFILES
-- =====================================================

CREATE TABLE IF NOT EXISTS student_profiles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  student_id VARCHAR(50) NOT NULL,
  session VARCHAR(20) NOT NULL,
  department VARCHAR(120) NOT NULL,
  block VARCHAR(30) NOT NULL DEFAULT '',
  room_number VARCHAR(20) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_student_profile_user (user_id),
  UNIQUE KEY uq_student_id (student_id),

  CONSTRAINT fk_student_profile_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE
);

-- =====================================================
-- EMAIL VERIFICATIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS email_verifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  student_id VARCHAR(50) NOT NULL,
  otp_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_verification_email (email),
  KEY idx_verification_expiry (expires_at)
);


-- categories / priorities / statuses ek table e, resource column diye alada
CREATE TABLE IF NOT EXISTS config_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resource ENUM('categories','priorities','statuses') NOT NULL,
  name VARCHAR(60) NOT NULL,
  description VARCHAR(200) NOT NULL DEFAULT '',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_config_resource_name (resource, name)
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role ENUM('Student','Hall Authority','Maintenance Staff','Admin') NOT NULL,
  label VARCHAR(120) NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_role_label (role, label)
);

CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(50) PRIMARY KEY,
  value JSON NOT NULL
);

CREATE TABLE IF NOT EXISTS notification_events (
  `key` VARCHAR(60) PRIMARY KEY,
  label VARCHAR(120) NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS admin_notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type ENUM('user','alert','system','report') NOT NULL DEFAULT 'system',
  title VARCHAR(150) NOT NULL,
  message VARCHAR(500) NOT NULL,
  timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  KEY idx_notif_time (timestamp)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_id INT UNSIGNED NULL,
  user_name VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL,
  action VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) NOT NULL DEFAULT '',
  description VARCHAR(500) NOT NULL DEFAULT '',
  KEY idx_audit_time (timestamp),
  KEY idx_audit_action (action),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Admin dashboard/report er jonno minimal. Pore Student/Hall Authority backend e barben
CREATE TABLE IF NOT EXISTS complaints (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  complaint_code VARCHAR(30) NOT NULL,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(60) NOT NULL,
  priority VARCHAR(30) NOT NULL DEFAULT 'Medium',
  status ENUM('Pending','Assigned','In Progress','Resolved','Closed','Reopened','Rejected') NOT NULL DEFAULT 'Pending',
  hall_id INT UNSIGNED NULL,
  student_id INT UNSIGNED NULL,
  due_date DATETIME NULL,
  resolved_at DATETIME NULL,
  reopen_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_complaint_code (complaint_code),
  KEY idx_complaints_status (status),
  KEY idx_complaints_created (created_at),
  KEY idx_complaints_resolved (resolved_at),
  CONSTRAINT fk_complaints_hall FOREIGN KEY (hall_id) REFERENCES halls(id) ON DELETE SET NULL,
  CONSTRAINT fk_complaints_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Notification (Student / Hall Authority / Maintenance Staff). Details: sql/notifications.sql
CREATE TABLE IF NOT EXISTS user_notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  type VARCHAR(30) NOT NULL,
  title VARCHAR(150) NOT NULL,
  message VARCHAR(500) NOT NULL,
  complaint_id INT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_un_user (user_id, is_read, created_at),
  CONSTRAINT fk_un_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_un_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);
