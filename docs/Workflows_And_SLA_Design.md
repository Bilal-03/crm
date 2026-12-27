# Workflows & SLA Policy Design

This document captures the operational business systems powering **CRM Pro**: the **Lead-to-Cash** lifecycle, the **Stage-Transition SLA State Machine**, and the consulting-default SLA policy rationale.

---

## 1. End-to-End B2B Consulting Lead-to-Cash Flow

```mermaid
flowchart LR
  L["Lead Captured\n(LinkedIn / Referral / Web)"] --> Q{"4h First-Response\nSLA Task"}
  Q -->|"Qualified"| C["Idempotent Conversion\n(Account + Contact + Deal)"]
  C --> P["Configurable Pipeline\n(New → Qualified → Follow-up → Proposal)"]
  P -->|"Stage Change"| R["Auto Stage-Transition\nReminder + SLA Timer"]
  R --> QT["Versioned Quote\n(INR / USD + GST Split)"]
  QT -->|"Accepted"| INV["Protected Invoice\n(DRAFT → SENT → PARTIAL/OVERDUE → PAID)"]
  INV --> PAY["Payment Ledger\n(NEFT / RTGS / UPI / Wire)"]
  PAY --> REP["Management Reports\n(Cash Collected + SLA Adherence)"]
```

---

## 2. Deal SLA Lifecycle & Escalation State Machine

```mermaid
stateDiagram-v2
  [*] --> OnTrack: Deal enters open stage\n(sla_due_at = entered + max_stage_hours)
  OnTrack --> OnTrack: Follow-up completed\n(on time)
  OnTrack --> AtRisk: Elapsed >= 75% of max_stage_hours
  AtRisk --> OnTrack: Advances to next stage\n(logs stage_sla_met)
  AtRisk --> Breached: NOW > sla_due_at\n(logs stage_sla_breached)
  Breached --> Escalated: Automation rule fires\n(notify admin/owner)
  Escalated --> OnTrack: Deal moves forward\n(new stage SLA starts)
  OnTrack --> Closed: Marked Won / Lost\n(sla_due_at cleared)
  AtRisk --> Closed: Marked Won / Lost
  Breached --> Closed: Marked Won / Lost
```

---

## 3. Default Consulting SLA Policy Matrix

| Pipeline Stage | First Response SLA | Max Stage Duration | Follow-up Cadence | Escalation Role | Business Rationale |
| --- | --- | --- | --- | --- | --- |
| **New Lead** | `4h` | `48h` (2d) | `24h` | `admin` | Speed-to-lead dominates B2B advisory win rates; stalling >48h without qualification signals poor routing. |
| **Qualified** | — | `120h` (5d) | `48h` | `admin` | Enough buffer to run discovery workshop and map stakeholders without losing buyer momentum. |
| **Follow-up** | — | `168h` (7d) | `72h` | `admin` | Accommodates internal prospect budget/IT alignment while preventing silent "ghosting." |
| **Proposal** | — | `240h` (10d) | `72h` | `owner` | Commercial/SOW legal review takes longer; breaches escalate to Managing Partner (`owner`) because late-stage revenue is at risk. |

### Guardrails Against Gaming
- Moving a deal rapidly through stages without scheduling an actual customer activity triggers **"No next activity"** on the Deal card and Deal detail drawer.
- Historical SLA events (`sla_events`) are **immutable** — overwriting a policy only recalculates currently open deal deadlines, never rewriting past breaches.
- Automated reminders are deduplicated via `(workspace_id, source_type, source_id)` so manual retries or cron overlaps never spam consultants with duplicate tasks.

---

## 4. Pre-Built Automation Templates

Managers can install all three rules in one click from **SLA & Slippage** or **Automations**:

1. **`New Lead → First-Response SLA Task`** (`lead_created` → `create_activity` due in 4h, priority `high`).
2. **`Stage Transition → Follow-up Reminder`** (`deal_stage_changed` → `create_activity` due in 48h + `create_notification`).
3. **`SLA Breach → Manager Escalation`** (`sla_breached` → `create_notification` to owner/admin).

Failed automation jobs retry with exponential backoff (`30s → 60s → 120s`, capped at `1h`), then land visibly in `dead_letter` for manual manager recovery after fixing underlying data.
