-- Study Sathi — Cloudflare D1 Schema for Manual eSewa QR Verification
CREATE TABLE IF NOT EXISTS payment_submissions (
  id TEXT PRIMARY KEY,
  user_email TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  amount_npr INTEGER NOT NULL,
  transaction_code TEXT UNIQUE NOT NULL,
  screenshot_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME
);

CREATE INDEX IF NOT EXISTS idx_payment_submissions_status
  ON payment_submissions(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_submissions_email
  ON payment_submissions(user_email);

-- Account entitlement table (sets is_pro = 1 on approval)
CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  is_pro INTEGER NOT NULL DEFAULT 0,
  pro_plan TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
