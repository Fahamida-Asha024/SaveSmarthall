USE hallmate;

-- Student / Hall Authority / Maintenance Staff er personal notification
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

-- Reject korar reason student ke dekhanor jonno.
-- Column age thakle "Duplicate column" error ashbe, segula ignore koro.
ALTER TABLE complaints ADD COLUMN rejection_reason VARCHAR(500) NULL;
