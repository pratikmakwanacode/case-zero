-- Tamper-evident hash-chained security audit logs
CREATE TABLE IF NOT EXISTS security_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  actor_user_id UUID,
  target_investigation_id UUID,
  severity TEXT NOT NULL DEFAULT 'info',
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  prev_hash TEXT NOT NULL,
  entry_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_created_at
  ON security_audit_logs (created_at ASC);

ALTER TABLE security_audit_logs ENABLE ROW LEVEL SECURITY;

-- Explicitly deny all direct access to anon and authenticated roles;
-- only the backend service_role may read or append audit records.
REVOKE ALL ON TABLE security_audit_logs FROM anon, authenticated;
