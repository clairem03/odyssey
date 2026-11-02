-- Run this once against the project database to add in-app notifications
-- (issue #42). No migration tool is set up for this project, so apply it
-- by hand, the same way the other tables were created.

CREATE TABLE notifications (
  notification_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id),
  program_id INTEGER REFERENCES programs(program_id),
  type VARCHAR(30) NOT NULL DEFAULT 'announcement',
  title VARCHAR(255) NOT NULL,
  body TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
