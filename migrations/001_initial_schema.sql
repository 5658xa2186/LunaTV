-- ============================================
-- lunatv (szemeng76) - Cloudflare D1 資料庫結構
-- 由 lunatv 自帶 SqliteStorage.initTables() 的 DDL 原樣轉錄（D1 即 SQLite，語法相同）。
-- 部署時由 .github/workflows/cloudflare-deploy.yml 以 wrangler d1 execute 執行。
-- ============================================

CREATE TABLE IF NOT EXISTS users (
  username TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users_v2 (
  username TEXT PRIMARY KEY,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  banned INTEGER NOT NULL DEFAULT 0,
  tags TEXT,
  enabled_apis TEXT,
  oidc_sub TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_v2_oidc_sub ON users_v2(oidc_sub);

CREATE TABLE IF NOT EXISTS play_records (
  username TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (username, key)
);

CREATE TABLE IF NOT EXISTS favorites (
  username TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (username, key)
);

CREATE TABLE IF NOT EXISTS reminders (
  username TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (username, key)
);

CREATE TABLE IF NOT EXISTS search_history (
  username TEXT NOT NULL,
  keyword TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (username, keyword)
);

CREATE TABLE IF NOT EXISTS skip_configs (
  username TEXT NOT NULL,
  source TEXT NOT NULL,
  id TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (username, source, id)
);

CREATE TABLE IF NOT EXISTS episode_skip_configs (
  username TEXT NOT NULL,
  source TEXT NOT NULL,
  id TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (username, source, id)
);

CREATE TABLE IF NOT EXISTS admin_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cache (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  expires_at INTEGER
);

CREATE TABLE IF NOT EXISTS login_stats (
  username TEXT PRIMARY KEY,
  login_count INTEGER NOT NULL DEFAULT 0,
  first_login_time INTEGER,
  last_login_time INTEGER,
  last_login_date INTEGER,
  last_login_ip TEXT,
  last_login_location TEXT,
  last_login_device TEXT,
  last_login_browser TEXT,
  last_login_os TEXT
);

CREATE TABLE IF NOT EXISTS emby_configs (
  username TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crash_logs (
  timestamp TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
