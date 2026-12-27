-- Diagnostic & optional reconciliation script for legacy invoices whose
-- subtotal > 0 but total_amount was stored as 0.00 (e.g., INV-3070).
--
-- Step 1: ALWAYS run this read-only diagnostic first and verify results.
SELECT
  i.id,
  i.invoice_number,
  i.status,
  i.currency,
  i.subtotal,
  i.tax_amount,
  i.discount_amount,
  i.total_amount,
  i.amount_paid,
  i.credited_amount,
  i.balance_due,
  COALESCE((
    SELECT SUM(p.amount)
    FROM payments p
    WHERE p.invoice_id = i.id AND p.workspace_id = i.workspace_id AND p.status = 'settled'
  ), 0) AS settled_payments_sum,
  ROUND(GREATEST(0, i.subtotal - i.discount_amount + i.tax_amount), 2) AS expected_total
FROM invoices i
WHERE i.subtotal > 0
  AND i.total_amount = 0
ORDER BY i.invoice_date DESC, i.invoice_number ASC;

-- Step 2: ONLY after taking a Neon restore point/branch AND reviewing Step 1,
-- uncomment the transaction below to reconcile mismatched totals while keeping
-- paid/settled balances accurate.
/*
BEGIN;

WITH recomputed AS (
  SELECT
    i.id,
    i.workspace_id,
    ROUND(GREATEST(0, i.subtotal - i.discount_amount + i.tax_amount), 2) AS expected_total,
    COALESCE((
      SELECT SUM(p.amount)
      FROM payments p
      WHERE p.invoice_id = i.id AND p.workspace_id = i.workspace_id AND p.status = 'settled'
    ), 0) AS settled_paid
  FROM invoices i
  WHERE i.subtotal > 0
    AND i.total_amount = 0
)
UPDATE invoices i
SET
  total_amount = r.expected_total,
  amount_paid = CASE
    WHEN i.status = 'paid' AND r.settled_paid = 0 THEN r.expected_total
    ELSE r.settled_paid
  END,
  balance_due = CASE
    WHEN i.status = 'paid' AND r.settled_paid = 0 THEN 0
    ELSE GREATEST(0, r.expected_total - r.settled_paid - i.credited_amount)
  END,
  updated_at = NOW()
FROM recomputed r
WHERE i.id = r.id
  AND i.workspace_id = r.workspace_id;

-- Verify zero corrupted rows remain:
SELECT COUNT(*) AS remaining_corrupted
FROM invoices
WHERE subtotal > 0 AND total_amount = 0;

COMMIT;
*/
