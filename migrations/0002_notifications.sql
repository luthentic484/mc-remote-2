-- Optional D1 migration for admin username-change notifications.
-- Note: The Worker also runs CREATE TABLE IF NOT EXISTS automatically on first use.

CREATE TABLE IF NOT EXISTS admin_notifications (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'username_change',
  actor_discord_id TEXT NOT NULL,
  actor_discord_name TEXT NOT NULL,
  old_value TEXT NOT NULL DEFAULT '',
  new_value TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'web',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at
  ON admin_notifications(created_at DESC);
