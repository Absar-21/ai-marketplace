-- Fix: admin cannot see pending AI tool candidates
-- Run this whole file once in the Supabase SQL Editor.
-- It is idempotent: safe to run multiple times, and it does not delete data.
-- It creates the discovery tables if missing, grants access, and replaces
-- the old RLS policies (which queried auth.users and could fail with
-- "permission denied") with policies that read the admin role from the JWT.

-- 1. Tables (created only if missing)
CREATE TABLE IF NOT EXISTS ai_tool_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  website_url TEXT,
  logo_url TEXT,
  category TEXT,
  pricing TEXT,
  features JSONB,
  source TEXT NOT NULL,
  source_url TEXT,
  source_id TEXT,
  domain TEXT,
  popularity_evidence TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_checked_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id),
  CONSTRAINT valid_status CHECK (status IN ('pending', 'approved', 'rejected', 'duplicate')),
  CONSTRAINT valid_source CHECK (source IN ('github', 'huggingface', 'rss', 'manual'))
);

CREATE TABLE IF NOT EXISTS ai_discovery_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  source TEXT NOT NULL,
  items_found INTEGER DEFAULT 0,
  items_new INTEGER DEFAULT 0,
  items_duplicate INTEGER DEFAULT 0,
  items_rejected INTEGER DEFAULT 0,
  items_pending INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'running',
  error_message TEXT,
  CONSTRAINT valid_run_status CHECK (status IN ('running', 'completed', 'failed'))
);

CREATE TABLE IF NOT EXISTS ai_discovery_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL,
  name TEXT NOT NULL,
  config JSONB NOT NULL,
  enabled BOOLEAN DEFAULT true,
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_source_type CHECK (source_type IN ('github', 'huggingface', 'rss'))
);

CREATE INDEX IF NOT EXISTS idx_candidates_status ON ai_tool_candidates(status);
CREATE INDEX IF NOT EXISTS idx_candidates_domain ON ai_tool_candidates(domain);
CREATE INDEX IF NOT EXISTS idx_candidates_discovered_at ON ai_tool_candidates(discovered_at DESC);
CREATE INDEX IF NOT EXISTS idx_discovery_runs_started_at ON ai_discovery_runs(started_at DESC);

-- 2. Table-level grants (RLS below restricts which rows are visible)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ai_tool_candidates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ai_discovery_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ai_discovery_sources TO authenticated;
GRANT ALL ON TABLE ai_tool_candidates TO service_role;
GRANT ALL ON TABLE ai_discovery_runs TO service_role;
GRANT ALL ON TABLE ai_discovery_sources TO service_role;

-- 3. RLS: admins only, role read from the JWT (user_metadata or app_metadata)
ALTER TABLE ai_tool_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_discovery_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_discovery_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read candidates" ON ai_tool_candidates;
DROP POLICY IF EXISTS "Admins can insert candidates" ON ai_tool_candidates;
DROP POLICY IF EXISTS "Admins can update candidates" ON ai_tool_candidates;
DROP POLICY IF EXISTS "Admins can delete candidates" ON ai_tool_candidates;
DROP POLICY IF EXISTS "Admins can manage candidates" ON ai_tool_candidates;
CREATE POLICY "Admins can manage candidates"
  ON ai_tool_candidates
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

DROP POLICY IF EXISTS "Admins can read discovery runs" ON ai_discovery_runs;
DROP POLICY IF EXISTS "Admins can insert discovery runs" ON ai_discovery_runs;
DROP POLICY IF EXISTS "Admins can update discovery runs" ON ai_discovery_runs;
DROP POLICY IF EXISTS "Admins can manage discovery runs" ON ai_discovery_runs;
CREATE POLICY "Admins can manage discovery runs"
  ON ai_discovery_runs
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

DROP POLICY IF EXISTS "Admins can manage discovery sources" ON ai_discovery_sources;
CREATE POLICY "Admins can manage discovery sources"
  ON ai_discovery_sources
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

-- 4. Let admins publish an approved candidate into ai_tools.
-- Table-level grants are required in addition to the RLS policy below;
-- without the INSERT grant, approving fails with
-- "permission denied for table ai_tools".
GRANT INSERT ON TABLE ai_tools TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
-- (Policies are inert if RLS is disabled on ai_tools; public read is untouched.)
DROP POLICY IF EXISTS "Admins can insert tools" ON ai_tools;
CREATE POLICY "Admins can insert tools"
  ON ai_tools
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'user_metadata' ->> 'is_admin') = 'true'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

-- 5. Helper functions used by the Edge Function duplicate check
CREATE OR REPLACE FUNCTION normalize_domain(url TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN lower(regexp_replace(
    regexp_replace(COALESCE(url, ''), '^https?://(www\.)?', ''),
    '/.*$', ''
  ));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- The old version returned existing_id as UUID; drop it so the return
-- type can change to TEXT (ai_tools.id may not be a UUID).
DROP FUNCTION IF EXISTS check_duplicate_tool(TEXT, TEXT);

CREATE FUNCTION check_duplicate_tool(
  p_name TEXT,
  p_domain TEXT
)
RETURNS TABLE(
  is_duplicate BOOLEAN,
  existing_id TEXT,
  existing_table TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT true, ai_tools.id::TEXT, 'ai_tools'::TEXT
  FROM ai_tools
  WHERE lower(ai_tools.name) = lower(p_name)
     OR (p_domain <> '' AND normalize_domain(ai_tools.website_url) = p_domain)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT true, ai_tool_candidates.id::TEXT, 'ai_tool_candidates'::TEXT
    FROM ai_tool_candidates
    WHERE (lower(ai_tool_candidates.name) = lower(p_name)
       OR (p_domain <> '' AND ai_tool_candidates.domain = p_domain))
      AND ai_tool_candidates.status != 'rejected'
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::TEXT;
  END IF;
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION normalize_domain(TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION check_duplicate_tool(TEXT, TEXT) TO authenticated, service_role;

-- 6. Seed the GitHub discovery source if it is not there yet
INSERT INTO ai_discovery_sources (source_type, name, config, enabled)
SELECT 'github', 'GitHub AI Tools',
       '{"categories":["ai assistant","ai productivity","ai image generation","ai code assistant","ai writing","ai video"],"min_stars":5000,"max_results_per_category":20}'::jsonb,
       true
WHERE NOT EXISTS (
  SELECT 1 FROM ai_discovery_sources WHERE source_type = 'github'
);

-- 7. Quick check you can run afterwards:
-- SELECT status, count(*) FROM ai_tool_candidates GROUP BY status;
-- SELECT * FROM ai_discovery_runs ORDER BY started_at DESC LIMIT 5;
