-- Phase 9: SLA policies, SLA event ledger, stage-transition reminders,
-- and backward-compatible relationship unification for invoices and meetings.
-- Apply after migrations/014_phase8_security.sql.
BEGIN;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure pipeline_stages has a unique (id, workspace_id) target for the FK below.
-- (Idempotent guard in case an older database only had UNIQUE (id, pipeline_id, workspace_id).)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'pipeline_stages'::regclass
      AND contype = 'u'
      AND pg_get_constraintdef(oid) = 'UNIQUE (id, workspace_id)'
  ) THEN
    ALTER TABLE pipeline_stages ADD CONSTRAINT pipeline_stages_id_workspace_key UNIQUE (id, workspace_id);
  END IF;
END $$;

-- 1. Workspace-scoped per-stage SLA policies.
CREATE TABLE IF NOT EXISTS sla_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  pipeline_id UUID NOT NULL,
  stage_id UUID NOT NULL,
  name VARCHAR(160) NOT NULL CHECK (length(trim(name)) > 0),
  first_response_hours INTEGER CHECK (first_response_hours IS NULL OR first_response_hours > 0),
  max_stage_hours INTEGER NOT NULL CHECK (max_stage_hours > 0),
  follow_up_cadence_hours INTEGER NOT NULL CHECK (follow_up_cadence_hours > 0),
  escalate_to_role VARCHAR(16) NOT NULL DEFAULT 'admin'
    CHECK (escalate_to_role IN ('owner', 'admin')),
  auto_create_reminder BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, workspace_id),
  UNIQUE (workspace_id, stage_id),
  CONSTRAINT sla_policies_workspace_pipeline_fk FOREIGN KEY (pipeline_id, workspace_id)
    REFERENCES pipelines (id, workspace_id) ON DELETE CASCADE,
  CONSTRAINT sla_policies_workspace_stage_fk FOREIGN KEY (stage_id, workspace_id)
    REFERENCES pipeline_stages (id, workspace_id) ON DELETE CASCADE
);

-- 2. Deal SLA tracking columns (additive, safe for existing rows).
ALTER TABLE deals
  ADD COLUMN IF NOT EXISTS stage_entered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS sla_due_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS first_response_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_follow_up_at TIMESTAMPTZ;

-- Backfill stage_entered_at from latest deal_stage_history entry (or created_at).
UPDATE deals d
SET stage_entered_at = COALESCE(
  (
    SELECT MAX(h.changed_at)
    FROM deal_stage_history h
    WHERE h.workspace_id = d.workspace_id
      AND h.deal_id = d.id
      AND h.to_stage_id = d.stage_id
  ),
  d.created_at
);

CREATE INDEX IF NOT EXISTS deals_workspace_sla_idx
  ON deals (workspace_id, status, sla_due_at)
  WHERE status = 'open';

-- 3. Immutable SLA event ledger for adherence & slippage reporting.
CREATE TABLE IF NOT EXISTS sla_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  deal_id UUID NOT NULL,
  stage_id UUID NOT NULL,
  policy_id UUID,
  event_type VARCHAR(32) NOT NULL CHECK (
    event_type IN (
      'stage_sla_started',
      'stage_sla_met',
      'stage_sla_breached',
      'follow_up_slipped',
      'follow_up_completed'
    )
  ),
  due_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  hours_elapsed NUMERIC(10, 2),
  target_hours INTEGER,
  owner_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sla_events_workspace_deal_fk FOREIGN KEY (deal_id, workspace_id)
    REFERENCES deals (id, workspace_id) ON DELETE CASCADE,
  CONSTRAINT sla_events_workspace_stage_fk FOREIGN KEY (stage_id, workspace_id)
    REFERENCES pipeline_stages (id, workspace_id) ON DELETE CASCADE,
  CONSTRAINT sla_events_workspace_policy_fk FOREIGN KEY (policy_id, workspace_id)
    REFERENCES sla_policies (id, workspace_id) ON DELETE SET NULL (policy_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS sla_events_dedupe_idx
  ON sla_events (workspace_id, deal_id, stage_id, event_type, COALESCE(due_at, 'epoch'::timestamptz));

CREATE INDEX IF NOT EXISTS sla_events_workspace_created_idx
  ON sla_events (workspace_id, event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS sla_events_workspace_owner_idx
  ON sla_events (workspace_id, owner_user_id, created_at DESC);

-- 4. Incremental relationship unification (backward-compatible nullable FKs).
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS account_id UUID,
  ADD COLUMN IF NOT EXISTS contact_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'invoices_workspace_account_fk') THEN
    ALTER TABLE invoices
      ADD CONSTRAINT invoices_workspace_account_fk FOREIGN KEY (account_id, workspace_id)
      REFERENCES accounts (id, workspace_id) ON DELETE SET NULL (account_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'invoices_workspace_contact_fk') THEN
    ALTER TABLE invoices
      ADD CONSTRAINT invoices_workspace_contact_fk FOREIGN KEY (contact_id, workspace_id)
      REFERENCES contacts (id, workspace_id) ON DELETE SET NULL (contact_id);
  END IF;
END $$;

ALTER TABLE meetings
  ADD COLUMN IF NOT EXISTS deal_id UUID,
  ADD COLUMN IF NOT EXISTS account_id UUID,
  ADD COLUMN IF NOT EXISTS contact_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meetings_workspace_deal_fk') THEN
    ALTER TABLE meetings
      ADD CONSTRAINT meetings_workspace_deal_fk FOREIGN KEY (deal_id, workspace_id)
      REFERENCES deals (id, workspace_id) ON DELETE SET NULL (deal_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meetings_workspace_account_fk') THEN
    ALTER TABLE meetings
      ADD CONSTRAINT meetings_workspace_account_fk FOREIGN KEY (account_id, workspace_id)
      REFERENCES accounts (id, workspace_id) ON DELETE SET NULL (account_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meetings_workspace_contact_fk') THEN
    ALTER TABLE meetings
      ADD CONSTRAINT meetings_workspace_contact_fk FOREIGN KEY (contact_id, workspace_id)
      REFERENCES contacts (id, workspace_id) ON DELETE SET NULL (contact_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS invoices_workspace_account_idx ON invoices (workspace_id, account_id);
CREATE INDEX IF NOT EXISTS meetings_workspace_deal_idx ON meetings (workspace_id, deal_id, date_time DESC);
CREATE INDEX IF NOT EXISTS meetings_workspace_account_idx ON meetings (workspace_id, account_id, date_time DESC);

-- 5. Expand automation_rules.trigger_type to support SLA escalation rules.
ALTER TABLE automation_rules DROP CONSTRAINT IF EXISTS automation_rules_trigger_type_check;
ALTER TABLE automation_rules
  ADD CONSTRAINT automation_rules_trigger_type_check CHECK (
    trigger_type IN (
      'lead_created',
      'deal_stage_changed',
      'activity_overdue',
      'invoice_overdue',
      'deal_won',
      'sla_at_risk',
      'sla_breached'
    )
  );

-- Note: workspace_members.email rows that are NULL from early provisioning are
-- lazily hydrated from Clerk and persisted by server/members.js.

INSERT INTO schema_migrations (version) VALUES ('015_phase9_sla_and_unification')
ON CONFLICT (version) DO NOTHING;

COMMIT;
