-- AI Tool Discovery System - RLS Policies Fix
-- Uses auth.jwt() to check admin role directly from session token
-- Avoids querying auth.users table directly which causes permission denied errors

-- 1. Ensure RLS is enabled on discovery tables
ALTER TABLE IF EXISTS ai_tool_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_discovery_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_discovery_sources ENABLE ROW LEVEL SECURITY;

-- 2. Grant table-level access to authenticated users (RLS restricts actual row access)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ai_tool_candidates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ai_discovery_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ai_discovery_sources TO authenticated;

-- ==========================================================
-- 3. ai_tool_candidates Policies (Admin-only via auth.jwt())
-- ==========================================================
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
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- ==========================================================
-- 4. ai_discovery_runs Policies (Admin-only via auth.jwt())
-- ==========================================================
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
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- ==========================================================
-- 5. ai_discovery_sources Policies (Admin-only via auth.jwt())
-- ==========================================================
DROP POLICY IF EXISTS "Admins can manage discovery sources" ON ai_discovery_sources;

CREATE POLICY "Admins can manage discovery sources"
  ON ai_discovery_sources
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
