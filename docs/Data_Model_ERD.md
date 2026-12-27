# Data Model & Entity-Relationship Diagram (ERD)

**Database:** Neon PostgreSQL (39 tables across 15 reviewed migrations, `schema.sql` canonical fresh schema).  
**Tenant Boundary:** Every business table carries `workspace_id` with composite foreign keys `(entity_id, workspace_id)` to prevent cross-tenant linking bugs at the database level.

---

## 1. Core Domain ERD

```mermaid
erDiagram
  workspaces ||--o{ workspace_members : has
  workspaces ||--o{ pipelines : owns
  pipelines ||--o{ pipeline_stages : contains
  accounts ||--o{ contacts : employs
  accounts ||--o{ deals : sponsors
  contacts ||--o{ deals : primary_contact
  leads ||--o| deals : converts_to
  pipelines ||--o{ deals : tracks
  pipeline_stages ||--o{ deals : current_stage
  deals ||--o{ deal_stage_history : records

  pipeline_stages ||--o| sla_policies : governs
  deals ||--o{ sla_events : evaluates
  sla_policies ||--o{ sla_events : references

  deals ||--o{ activities : schedules
  deals ||--o{ meetings : hosts
  accounts ||--o{ meetings : links
  contacts ||--o{ meetings : links

  deals ||--o{ quotes : proposes
  quotes ||--o{ quote_items : line_items
  quotes ||--o| invoices : converts_to
  customers ||--o{ invoices : billed_to
  accounts ||--o{ invoices : optional_link
  contacts ||--o{ invoices : optional_link
  invoices ||--o{ tax_components : gst_breakdown
  invoices ||--o{ payments : settled_by
  invoices ||--o{ credit_notes : adjusted_by

  workspaces ||--o{ automation_rules : configures
  automation_rules ||--o{ automation_jobs : executes
  workspaces ||--o{ sales_goals : targets
```

---

## 2. Key Architectural Trade-Offs

### Incremental Relationship Unification (Migration `015`)
- **Problem:** Early prototype tables (`leads`, `customers`, `meetings`, `invoices`) coexisted with the normalized Phase 2 model (`accounts`, `contacts`, `deals`, `quotes`). For example, `invoices` required a `customer_id`, while `meetings` only accepted `lead_id`.
- **Decision:** Add **nullable, workspace-scoped foreign keys** (`account_id`, `contact_id` on `invoices`; `deal_id`, `account_id`, `contact_id` on `meetings`) while retaining legacy `customer_id` / `lead_id` columns.
- **Why this beat a big-bang rewrite:** Zero downtime, zero destructive migration risk on existing records, full backward compatibility with legacy API contracts, and clean incremental adoption inside the UI.

### Derived Financial State vs. Stored Totals
- Invoice `status`, `amount_paid`, `credited_amount`, and `balance_due` are updated transactionally alongside immutable `payments`, `credit_notes`, and `financial_audit_events`.
- A standalone diagnostic script ([reconcile-legacy-invoices.sql](file:///c:/Users/User/Downloads/projects/crm/scripts/reconcile-legacy-invoices.sql)) identifies pre-Phase-5 rows where `subtotal > 0` and `total_amount = 0` without silently mutating production history.

### Separate `sla_events` Ledger
- Rather than overwriting a single `sla_status` column on `deals`, every stage start, met SLA, and breached SLA writes a deduplicated row to `sla_events`. This keeps **historical SLA adherence %** accurate even after a deal advances or a policy threshold changes.

### Multi-Currency Safety
- `deals`, `quotes`, `invoices`, `payments`, and `sales_goals` all enforce ISO 4217 `CHAR(3)` currency codes. Dashboards and reports **never sum unlike currencies** without an explicit currency filter.
