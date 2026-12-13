-- Apply once through the migration runner after schema.sql.
ALTER TABLE users ADD COLUMN project_limit INT UNSIGNED NOT NULL DEFAULT 3;
CREATE TABLE IF NOT EXISTS project_feedback (
 id CHAR(36) PRIMARY KEY,
 project_id CHAR(36) NOT NULL,
 tester_id CHAR(36) NOT NULL,
 tested_version VARCHAR(64) NOT NULL,
 category ENUM('bug','performance','gameplay','suggestion','general') NOT NULL DEFAULT 'general',
 subject VARCHAR(160) NOT NULL,
 body TEXT NOT NULL,
 status ENUM('new','under_review','in_progress','resolved','dismissed') NOT NULL DEFAULT 'new',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
 FOREIGN KEY(tester_id) REFERENCES users(id),
 INDEX(project_id,status,created_at)
);
