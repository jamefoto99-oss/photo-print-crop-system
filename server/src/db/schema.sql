CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
  active INTEGER NOT NULL DEFAULT 1,
  allow_multi_device INTEGER NOT NULL DEFAULT 0,
  store_name TEXT,
  email TEXT,
  phone TEXT,
  bound_device_id TEXT,
  device_bound_at TIMESTAMPTZ,
  active_session_id TEXT,
  last_login_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invite_keys (
  id BIGSERIAL PRIMARY KEY,
  invite_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('unused', 'used', 'disabled')) DEFAULT 'unused',
  created_by BIGINT REFERENCES users(id),
  used_by BIGINT REFERENCES users(id),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exports (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  image_id TEXT NOT NULL,
  size_key TEXT NOT NULL,
  filename TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exports_user_created_at ON exports(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exports_image_id ON exports(image_id);

CREATE TABLE IF NOT EXISTS shop_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  settings_json TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS layout_presets (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  settings_json TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_layout_presets_user_created_at ON layout_presets(user_id, created_at DESC);
