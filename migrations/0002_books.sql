-- Add books table for personal Book Tracker (with cover_url supporting URLs or compressed data URLs)

CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  format TEXT,
  cover_url TEXT,
  current_page INTEGER,
  total_pages INTEGER,
  rating INTEGER,
  started_at TEXT,
  finished_at TEXT,
  notes TEXT,
  value_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_books_user ON books(user_id);
