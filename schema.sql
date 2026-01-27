CREATE EXTENSION IF NOT EXISTS pgcrypto; --for gen_random_uuid()

CREATE EXTENSION IF NOT EXISTS timescaledb; --if tiger cloud has timescale enabled then this will be kept, other wise it will be ignored

CREATE TABLE IF NOT EXISTS stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
    name TEXT NOT NULL,
    location TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stores(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    location TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

--RAW DATA TABLES
CREATE TABLE IF NOT EXISTS sales_daily (
    stores_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
    transactions INT NOT NULL DEFAULT 0,
    refunds INT NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (stores_id, day)
);

--labor data per storage per day
CREATE TABLE IF NOT EXISTS labor_daily (
    stores_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    labor_hours NUMERIC(10, 2) NOT NULL DEFAULT 0,
    labor_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (stores_id, day)
);

--log customer foot traffic and reviews
CREATE TABLE IF NOT EXISTS reviews(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stores_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    review_date DATE NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 and 5),
    review_text TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

--index for filtering reviews by its date and when it was stored
CREATE INDEX IF NOT EXISTS idx_reviews_store_date
ON reviews (stores_id, review_date);

-- This is computed from sales_daily + labor_daily + reviews
CREATE TABLE IF NOT EXISTS daily_kpis (
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  day DATE NOT NULL,

  labor_percent NUMERIC(6,2),         -- (labor_cost / revenue)*100
  refund_rate NUMERIC(6,4),           -- refunds / transactions
  sales_wow_change NUMERIC(8,4),      -- week-over-week % change
  avg_rating_7d NUMERIC(4,2),         -- rolling avg rating
  health_score INT,                   -- 0-100 score

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, day)
);

CREATE INDEX IF NOT EXISTS idx_daily_kpis_store_day
  ON daily_kpis(store_id, day DESC);

-- ==========================
-- AI OUTPUT TABLES
-- ==========================

-- One "run" of the AI assistant for a store
CREATE TABLE IF NOT EXISTS action_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  summary TEXT,                       -- short executive summary

  -- optional: store the model name or prompt version
  model_name TEXT,
  prompt_version TEXT
);

CREATE INDEX IF NOT EXISTS idx_action_plans_store_created
  ON action_plans(store_id, created_at DESC);

-- Individual action items inside an action plan
CREATE TABLE IF NOT EXISTS action_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_plan_id UUID NOT NULL REFERENCES action_plans(id) ON DELETE CASCADE,

  priority INT NOT NULL,              -- 1 = highest
  title TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  confidence NUMERIC(4,2) CHECK (confidence BETWEEN 0 AND 1),

  evidence TEXT,                      -- "why the model thinks this"
  steps JSONB,                        -- array of strings ["step1","step2",...]
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','done')),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_action_items_plan_priority
  ON action_items(action_plan_id, priority ASC);

-- ==========================
-- TIMESCALE (Optional but nice)
-- Convert daily time tables into hypertables if supported
-- ==========================
-- If these error, Tiger Cloud might not allow hypertable conversion
-- or you don't have permissions. It's OK to skip.

SELECT create_hypertable('sales_daily', 'day', if_not_exists => TRUE);
SELECT create_hypertable('labor_daily', 'day', if_not_exists => TRUE);
SELECT create_hypertable('daily_kpis', 'day', if_not_exists => TRUE);