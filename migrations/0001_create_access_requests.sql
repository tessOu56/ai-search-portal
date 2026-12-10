-- D1 migration: Create access_requests table for durable access request storage.
-- This replaces the in-memory Map that caused isolate-split issues on Workers.

CREATE TABLE IF NOT EXISTS access_requests (
  id TEXT PRIMARY KEY,
  asset_id TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  role TEXT NOT NULL,
  requester_id TEXT NOT NULL,
  status TEXT NOT NULL,
  permission_status TEXT NOT NULL,
  owner TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  decision_json TEXT,
  terms_accepted_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_access_requests_requester ON access_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_asset ON access_requests(asset_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON access_requests(status);
CREATE INDEX IF NOT EXISTS idx_access_requests_updated ON access_requests(updated_at DESC);

-- Audit events table for durable audit logging
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  actor_role TEXT,
  actor_id TEXT,
  resource_type TEXT,
  resource_id TEXT,
  decision_id TEXT,
  request_id TEXT,
  outcome TEXT,
  require_audit INTEGER DEFAULT 0,
  reasons_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_events_action ON audit_events(action);
CREATE INDEX IF NOT EXISTS idx_audit_events_request ON audit_events(request_id);
CREATE INDEX IF NOT EXISTS idx_audit_events_created ON audit_events(created_at DESC);

-- Idempotency keys table
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
