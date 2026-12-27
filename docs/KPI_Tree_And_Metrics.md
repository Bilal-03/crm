# KPI Tree & Metric Definitions

All metrics follow **strict event-date semantics** and **currency isolation** (INR ₹ and USD $ are never summed together).

---

## 1. Revenue & Systems KPI Tree

```mermaid
flowchart TD
  NS["North Star:\nQuarterly Collected Revenue (Base Currency)"]
  NS --> Rev["Closed-Won Bookings"]
  NS --> Cash["Collection Efficiency\n(Collected / Invoiced)"]
  Rev --> Open["Open Pipeline Count"]
  Rev --> Win["Win Rate (%)"]
  Rev --> ADS["Average Deal Size"]
  Rev --> Cycle["Sales Cycle (Days)"]
  Win --> SLA["Stage SLA Adherence (%)"]
  Cycle --> SLA
  SLA --> Slip["Follow-up Slippage Rate (%)"]
  SLA --> Resp["First-Response SLA Compliance (4h)"]
  Cash --> Overdue["Overdue Invoice Balance"]
```

---

## 2. Canonical Metric Dictionary

| Metric | Formula | Date / Scope Semantics | Guardrail Metric |
| --- | --- | --- | --- |
| **Open Pipeline** | `SUM(amount)` where `status = 'open'` | Current snapshot in selected currency. | Stage aging / SLA breach count (prevents bloated stale deals). |
| **Weighted Pipeline** | `SUM(amount × probability / 100)` where `status = 'open'` | Current snapshot; probability resets on stage change. | Commit accuracy (`actual won / commit forecast`). |
| **Win Rate** | `won / (won + lost) × 100` | Uses `effective_close_date` inside selected period. | Average deal size (prevents discounting purely to boost win rate). |
| **Sales Velocity** | `(open_deals × win_rate × avg_deal_size) / avg_cycle_days` | Combines snapshot volume with period conversion & cycle. | Slippage rate & lost-deal reason completeness. |
| **Revenue Collected** | `SUM(payments.amount)` where `status = 'settled'` | Attributed to `payment_date`, **never** invoice creation date. | Overdue AR balance & credit note ratio. |
| **SLA Adherence %** | `stage_sla_met / (stage_sla_met + stage_sla_breached) × 100` | Evaluated from immutable `sla_events` (falls back to open tracked deals if no exits yet). | **No-next-activity %** & win rate (prevents premature stage bumping to game SLA). |
| **Follow-up Slippage %** | `(overdue open follow-ups + completed late follow-ups) / total due follow-ups × 100` | Scoped strictly to actionable types (`task`, `call`, `meeting`, `email`, `follow_up`), excluding pure logs. | Overdue task cancellation/deletion count. |

---

## 3. Root-Cause Diagnostics Enabled by This Model

- **High Open Pipeline + Low Win Rate:** Inspect `Stage conversion and aging` table to isolate which stage leaks deals.
- **High SLA Adherence + Rising Cycle Time:** Signals reps may be bumping stages early to dodge timers → verify against `No next activity` and `stage_conversion`.
- **High Bookings + Low Collected Revenue:** Check `Invoices` overdue aging and `Delivery history` bounces (e.g., sandbox vs verified domain).
- **High Follow-up Slippage by Single Owner:** Use `Owner performance` + `Escalation queue` to rebalance territory workload before blaming rep skill.
