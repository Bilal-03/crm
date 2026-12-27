# Product Roadmap & RICE Prioritization

Scoring rubric: **RICE = (Reach × Impact × Confidence) / Effort**, where Reach = users/stakeholders impacted per quarter (scale 1–10), Impact = `3` massive / `2` high / `1` medium / `0.5` low, Confidence = `%`, Effort = person-weeks.

---

## 1. Prioritized Feature Matrix

| Initiative | Reach (1–10) | Impact | Confidence | Effort (wks) | RICE Score | Decision |
| --- | :---: | :---: | :---: | :---: | :---: | --- |
| **Bug fixes (404 tab crash, raw Clerk IDs, ISO dates, prompt modals, contradiction)** | 10 | 3 | 100% | 1.0 | **30.0** | **Shipped (Phase 9)** |
| **Client-side Interactive Demo Sandbox (`/demo`)** | 10 | 3 | 95% | 1.5 | **19.0** | **Shipped (Phase 9)** |
| **SLA & Follow-up Slippage module + Stage-transition reminders** | 8 | 3 | 90% | 2.0 | **10.8** | **Shipped (Phase 9)** |
| **Incremental FK unification (Invoices ↔ Accounts, Meetings ↔ Deals)** | 7 | 2 | 95% | 1.5 | **8.9** | **Shipped (Phase 9)** |
| **Monolith decomposition (`crm-system.jsx` 5.2k → ~500 lines)** | 6 | 2 | 90% | 1.5 | **7.2** | **Shipped (Phase 9)** |
| **Custom Resend verified domain + Clerk production keys** | 8 | 2 | 90% | 2.5 | **5.8** | **Deferred** (needs custom domain purchase) |
| **BANT / MEDDIC qualification scorecard** | 6 | 1 | 80% | 2.0 | **2.4** | **Deferred** (phase 10 candidate) |
| **WhatsApp Business follow-up notifications** | 8 | 2 | 60% | 6.0 | **1.6** | **Deferred** (high Meta approval & webhook maintenance cost) |
| **AI lead scoring / email drafting** | 7 | 1 | 50% | 4.0 | **0.9** | **Cut for now** (adds LLM cost + hallucination risk before baseline SLA discipline is solid) |
| **Full destructive schema rewrite (drop legacy `leads`/`customers`)** | 4 | 1 | 70% | 5.0 | **0.6** | **Rejected** (high data-loss risk, zero visible customer benefit vs incremental FKs) |

---

## 2. Key Product Trade-Offs

1. **Client-side Demo Sandbox vs. Public DB Endpoint:** Choosing an in-memory client-side sandbox (`src/demo/demo-api-client.js`) eliminated DB exposure, auth bypass risk, cold-start latency, and cross-visitor data vandalism while still letting interviewers click through every interactive flow.
2. **Deterministic SLA Rules vs. AI Risk Scoring:** A predictable, auditable rule engine (`max_stage_hours`, 75% at-risk warning, immutable `sla_events`) builds far higher manager trust than a black-box AI score.
3. **Keeping Clerk + Neon vs. Migrating to Supabase:** Rewriting working auth, 37 SQL tables, and 40+ route handlers would have delivered zero new business value compared to fixing real UX bugs and adding SLA governance.
