# Product Requirements Document (PRD) — B2B Consulting CRM (CRM Pro)

**Author:** Bilal Choudhary  
**Status:** Implemented (v2 — Phase 9 SLA & Demo Sandbox)  
**Target Domain:** Indian & Global B2B Consulting / Advisory Firms (INR ₹ primary, USD $ multi-currency)  
**Live Interactive Demo:** `/demo` (zero sign-in required; client-side fictional dataset)

---

## 1. Problem Statement

Small-to-mid-sized B2B consulting teams frequently manage sales across disconnected spreadsheets, WhatsApp threads, email drafts, and manual invoicing docs. This creates four operational failure modes:

1. **Opaque pipeline health:** Leadership cannot quickly answer total open value, weighted forecast, stage aging, or which currency totals belong together.
2. **Follow-up slippage:** Leads sit uncontacted after inbound inquiry or stage transitions because reminders depend on rep memory rather than system-enforced SLAs.
3. **Broken Quote-to-Cash continuity:** Quotes, GST tax components (`CGST`/`SGST`/`IGST`), accepted-quote conversions, invoices, partial payments, and credit notes live in separate tools, causing reconciliation errors.
4. **Access & accountability gaps:** Junior consultants and managers see the same cluttered records without role-based scoping, audit trails, or failure-recovery visibility for emails and automations.

## 2. Target Personas & Jobs-to-be-Done (JTBD)

| Persona | Role in RBAC | Core Job-to-be-Done | Key Pain Point |
| --- | --- | --- | --- |
| **Managing Partner / Founder** | `owner` | Forecast quarterly collected revenue (without mixing INR & USD) and review team quota pacing. | Blind spots on stalled deals & uncollected invoices. |
| **Sales Lead / RevOps Manager** | `admin` | Enforce response & stage-aging SLAs, intervene on breaches, assign leads, and inspect conversion drop-offs. | Discovering dead deals only at end-of-quarter reviews. |
| **Consultant / Account Rep** | `member` | Work a prioritized daily follow-up queue (`My Day`), log discovery notes/meetings, and send clean quotes. | Cluttered tools & manual reminder creation after every stage move. |

## 3. Scope — Goals vs. Non-Goals

### In Scope (Goals)
- Workspace-scoped multi-tenant B2B CRM (`owner` / `admin` / `member` RBAC).
- Modular **Lead → Account / Contact / Deal → Quote → Invoice → Payment** lifecycle with backward-compatible unification.
- Configurable **per-stage SLA policies**, automated stage-transition follow-up reminders, breach escalation queue, and adherence/slippage reporting.
- **Multi-currency safety** (never summing INR and USD directly) with GST-ready tax components (`CGST`, `SGST`, `IGST`, zero-rated export LUT).
- Constrained **Trigger → Condition → Action** workflow engine with idempotent jobs, exponential backoff, dead-letter queue, and manager retry.
- Recruiter/stakeholder-accessible **Interactive Demo Sandbox (`/demo`)** with realistic B2B consulting data.

### Out of Scope (Non-Goals)
- Full double-entry accounting / GST e-invoice portal filing (handled by Tally/Zoho Books downstream).
- Automated outbound cold-email sequences or bulk spam campaigns.
- Custom drag-and-drop report builder / BI SQL editor (fixed high-signal management KPIs prevent metric drift).
- Native mobile iOS/Android apps (responsive web down to `390px` covers field review).

## 4. Functional Requirements & Acceptance Criteria

| ID | Capability | Acceptance Criteria |
| --- | --- | --- |
| FR-1 | **Pipeline Visibility** | Kanban & table views show deal value, weighted value (`amount × probability`), close date, owner, and SLA status badge. Stage moves recalculate probability, `stage_entered_at`, `sla_due_at`, and append `deal_stage_history`. |
| FR-2 | **SLA Policies & Slippage** | Managers configure `first_response_hours`, `max_stage_hours`, `follow_up_cadence_hours`, `escalate_to_role`, and `auto_create_reminder` per open stage. Open deals at ≥75% elapsed show **At Risk**; >100% show **Breached**. |
| FR-3 | **Automated Stage Reminders** | Moving a deal to a stage with `auto_create_reminder = true` idempotently creates a high-priority `follow_up` activity due after `follow_up_cadence_hours`. |
| FR-4 | **Quote-to-Cash Integrity** | Quotes are versioned and link to deals. Invoices require reconciled totals (`subtotal - discount + tax = total`), protect sent/paid invoices from silent deletion, and replace `window.prompt()` with audited `ReasonDialog` modals. |
| FR-5 | **Unified Relationships** | Invoices support optional `account_id`/`contact_id` alongside `customer_id`; Meetings can link to any valid Deal, Lead, Account, or Contact. |
| FR-6 | **Actionable Activity Clarity** | Pure audit logs (`meeting_scheduled`, `lead_created`) never masquerade as next actions; `DealDetailDrawer` badges and `Next activity` field read from the exact same `isActionableActivity()` selector. |
| FR-7 | **Safe RBAC & Demo Access** | `member` sees only assigned records and team/own goals. `/demo` operates purely in-memory with zero auth bypass and zero database mutation. |

## 5. Non-Functional Requirements

- **Security:** Clerk JWT verification with `authorizedParties` enforcement in production; parameterized SQL only; DB-backed rate limiting; Svix-verified Resend webhooks; encrypted Google Calendar OAuth tokens; zero secrets exposed via `VITE_` prefixes.
- **Accessibility:** Keyboard `Escape` closes all modals/drawers/popovers; programmatic `<label htmlFor>` links; non-color text/icon status cues; responsive targets verified across `390px`, `414px`, `1280px`, and `1440px`.
- **Reliability:** Idempotency keys on outbound messages and automation events; immutable audit trails (`financial_audit_events`, `sla_events`, `audit_events`).
- **Maintainability:** Thin route container (`crm-system.jsx`) delegating to focused feature workspaces in `src/features/*`.
