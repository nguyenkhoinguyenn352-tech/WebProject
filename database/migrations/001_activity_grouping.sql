-- Work Logger: Activity Grouping - migration 001
-- Based on the schema in WebProject-main.zip (database/schema.sql).
-- IMPORTANT: Back up the live database first.
-- Run ONCE in the intended MySQL database (select the correct database in your SQL client).
-- MySQL DDL statements are not atomically rolled back as a group.

-- Groups belong to individual Work Logger users.
CREATE TABLE activity_groups (
    group_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    group_type ENUM('course', 'project', 'other') NOT NULL,
    group_name VARCHAR(255) NOT NULL,
    group_code VARCHAR(100) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_activity_groups_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE CASCADE,
    INDEX idx_activity_groups_user_id (user_id),
    UNIQUE KEY uq_activity_groups_user_code (user_id, group_code)
);

-- Planned tasks may optionally belong to a group.
ALTER TABLE scheduled_items
    ADD COLUMN group_id INT DEFAULT NULL,
    ADD INDEX idx_scheduled_items_group_id (group_id),
    ADD CONSTRAINT fk_scheduled_items_group
        FOREIGN KEY (group_id) REFERENCES activity_groups(group_id)
        ON DELETE SET NULL;

-- Actual work logs may optionally belong to a group.
-- activity_name is a stable label such as 'Deliver Lectures' or
-- 'Grading Assignments', separate from the free-text description.
ALTER TABLE work_logs
    ADD COLUMN group_id INT DEFAULT NULL,
    ADD COLUMN activity_name VARCHAR(255) DEFAULT NULL,
    ADD INDEX idx_work_logs_group_id (group_id),
    ADD CONSTRAINT fk_work_logs_group
        FOREIGN KEY (group_id) REFERENCES activity_groups(group_id)
        ON DELETE SET NULL;

-- Existing scheduled items and work logs keep their data and are ungrouped.
-- The new backend MUST validate that any submitted group_id belongs to
-- the authenticated user; the foreign key alone does not enforce ownership.
