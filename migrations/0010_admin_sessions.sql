CREATE TABLE IF NOT EXISTS store_admin_sessions (
  token TEXT PRIMARY KEY,
  actor_label TEXT NOT NULL DEFAULT 'desk-admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS store_admin_sessions_expires_idx
  ON store_admin_sessions (expires_at);

ALTER TABLE store_admin_sessions ENABLE ROW LEVEL SECURITY;
