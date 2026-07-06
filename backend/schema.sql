CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS holdings (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity NUMERIC(20, 8) NOT NULL,
  avg_price NUMERIC(20, 8) NOT NULL,
  current_price NUMERIC(20, 8) NOT NULL,
  total_amount NUMERIC(20, 8) NOT NULL DEFAULT 0,
  commissions NUMERIC(20, 8) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'ARS',
  asset_type TEXT NOT NULL DEFAULT 'cedear',
  cedear_ratio NUMERIC(20, 8),
  ratio_label TEXT,
  underlying_price NUMERIC(20, 8),
  purchase_date DATE NOT NULL,
  purchase_price NUMERIC(20, 8) NOT NULL,
  byma_commission NUMERIC(20, 8) NOT NULL DEFAULT 0,
  broker_commission NUMERIC(20, 8) NOT NULL DEFAULT 0,
  purchase_mep_rate NUMERIC(20, 8),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_holdings_user_id ON holdings(user_id);
CREATE INDEX IF NOT EXISTS idx_holdings_user_symbol ON holdings(user_id, symbol);

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  holding_id UUID REFERENCES holdings(id) ON DELETE SET NULL,
  symbol TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('buy', 'sell')),
  quantity NUMERIC(20, 8) NOT NULL,
  price NUMERIC(20, 8) NOT NULL,
  byma_commission NUMERIC(20, 8) NOT NULL DEFAULT 0,
  broker_commission NUMERIC(20, 8) NOT NULL DEFAULT 0,
  sale_mep_rate NUMERIC(20, 8),
  realized_gain_loss NUMERIC(20, 8),
  currency TEXT NOT NULL DEFAULT 'ARS',
  date TIMESTAMPTZ NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_holding_id ON transactions(holding_id);

CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR NOT NULL COLLATE "default" PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_session_expire ON session(expire);
