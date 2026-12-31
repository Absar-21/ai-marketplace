-- AI Tool Discovery System
-- Creates tables for automatic discovery and admin review

-- 1. AI Tool Candidates Table
CREATE TABLE IF NOT EXISTS ai_tool_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  website_url TEXT,
  logo_url TEXT,
  category TEXT,
  pricing TEXT,
  features JSONB,

  -- Discovery metadata
  source TEXT NOT NULL, -- 'github', 'huggingface', 'rss', 'manual'
  source_url TEXT, -- URL where tool was discovered
  source_id TEXT, -- External ID from source
  domain TEXT, -- Normalized domain for duplicate detection
  popularity_evidence TEXT, -- Why we think this is famous/established

  -- Status workflow
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'duplicate'
  rejection_reason TEXT,

  -- Timestamps
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_checked_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id),

  -- Constraints
  CONSTRAINT valid_status CHECK (status IN ('pending', 'approved', 'rejected', 'duplicate')),
  CONSTRAINT valid_source CHECK (source IN ('github', 'huggingface', 'rss', 'manual'))
);

-- Index for common queries (IF NOT EXISTS)
CREATE INDEX IF NOT EXISTS idx_candidates_status ON ai_tool_candidates(status);
CREATE INDEX IF NOT EXISTS idx_candidates_domain ON ai_tool_candidates(domain);
CREATE INDEX IF NOT EXISTS idx_candidates_discovered_at ON ai_tool_candidates(discovered_at DESC);
CREATE INDEX IF NOT EXISTS idx_candidates_source ON ai_tool_candidates(source);

-- 2. Discovery Runs Log Table
CREATE TABLE IF NOT EXISTS ai_discovery_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  source TEXT NOT NULL,

  -- Statistics
  items_found INTEGER DEFAULT 0,
  items_new INTEGER DEFAULT 0,
  items_duplicate INTEGER DEFAULT 0,
  items_rejected INTEGER DEFAULT 0,
  items_pending INTEGER DEFAULT 0,

  -- Status
  status TEXT NOT NULL DEFAULT 'running', -- 'running', 'completed', 'failed'
  error_message TEXT,

  CONSTRAINT valid_run_status CHECK (status IN ('running', 'completed', 'failed'))
);

CREATE INDEX IF NOT EXISTS idx_discovery_runs_started_at ON ai_discovery_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_discovery_runs_status ON ai_discovery_runs(status);

-- 3. Discovery Sources Configuration Table
CREATE TABLE IF NOT EXISTS ai_discovery_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL, -- 'github', 'huggingface', 'rss'
  name TEXT NOT NULL,
  config JSONB NOT NULL, -- Source-specific configuration
  enabled BOOLEAN DEFAULT true,
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT valid_source_type CHECK (source_type IN ('github', 'huggingface', 'rss'))
);

CREATE INDEX IF NOT EXISTS idx_discovery_sources_enabled ON ai_discovery_sources(enabled);

-- 4. RLS Policies

-- Public can read published tools (existing table - don't modify)
-- ALTER TABLE ai_tools ENABLE ROW LEVEL SECURITY;
-- This policy should already exist - DO NOT recreate

-- Candidates: Only admins can access
ALTER TABLE ai_tool_candidates ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies to make migration idempotent
DROP POLICY IF EXISTS "Admins can read candidates" ON ai_tool_candidates;
CREATE POLICY "Admins can read candidates"
  ON ai_tool_candidates
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can insert candidates" ON ai_tool_candidates;
CREATE POLICY "Admins can insert candidates"
  ON ai_tool_candidates
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can update candidates" ON ai_tool_candidates;
CREATE POLICY "Admins can update candidates"
  ON ai_tool_candidates
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

-- Discovery runs: Admin-only access
ALTER TABLE ai_discovery_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read discovery runs" ON ai_discovery_runs;
CREATE POLICY "Admins can read discovery runs"
  ON ai_discovery_runs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can insert discovery runs" ON ai_discovery_runs;
CREATE POLICY "Admins can insert discovery runs"
  ON ai_discovery_runs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can update discovery runs" ON ai_discovery_runs;
CREATE POLICY "Admins can update discovery runs"
  ON ai_discovery_runs
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

-- Discovery sources: Admin-only access
ALTER TABLE ai_discovery_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage discovery sources" ON ai_discovery_sources;
CREATE POLICY "Admins can manage discovery sources"
  ON ai_discovery_sources
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'admin'
    )
  );

-- 5. Helper function to normalize domain
CREATE OR REPLACE FUNCTION normalize_domain(url TEXT)
RETURNS TEXT AS $$
BEGIN
  -- Extract domain from URL
  RETURN lower(regexp_replace(
    regexp_replace(url, '^https?://(www\.)?', ''),
    '/.*$', ''
  ));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 6. Helper function to check for duplicates
CREATE OR REPLACE FUNCTION check_duplicate_tool(
  p_name TEXT,
  p_domain TEXT
)
RETURNS TABLE(
  is_duplicate BOOLEAN,
  existing_id UUID,
  existing_table TEXT
) AS $$
BEGIN
  -- Check in published tools
  RETURN QUERY
  SELECT
    true as is_duplicate,
    ai_tools.id,
    'ai_tools'::TEXT as existing_table
  FROM ai_tools
  WHERE
    lower(ai_tools.name) = lower(p_name)
    OR normalize_domain(ai_tools.website_url) = p_domain
  LIMIT 1;

  -- If not found in published tools, check candidates
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT
      true as is_duplicate,
      ai_tool_candidates.id,
      'ai_tool_candidates'::TEXT as existing_table
    FROM ai_tool_candidates
    WHERE
      (lower(ai_tool_candidates.name) = lower(p_name)
      OR ai_tool_candidates.domain = p_domain)
      AND ai_tool_candidates.status != 'rejected'
    LIMIT 1;
  END IF;

  -- If still not found, return no duplicate
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::TEXT;
  END IF;
END;
$$ LANGUAGE plpgsql;
