import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { validateInvoice, validateMeeting } from '../../server/validation.js';
import { AUTOMATION_TRIGGERS } from '../../server/automations.js';

const schema = fs.readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8');
const migration = fs.readFileSync(new URL('../../migrations/015_phase9_sla_and_unification.sql', import.meta.url), 'utf8');
const router = fs.readFileSync(new URL('../../api/[...route].js', import.meta.url), 'utf8');
const revenueUi = fs.readFileSync(new URL('../../src/features/revenue/RevenueWorkspace.jsx', import.meta.url), 'utf8');

test('Phase 9 migration and fresh schema include SLA tables, unified FKs, and SLA automation triggers', () => {
  for (const needle of ['sla_policies', 'sla_events', 'stage_entered_at', 'sla_due_at', 'sla_at_risk', 'sla_breached', '015_phase9_sla_and_unification']) {
    assert.match(migration, new RegExp(needle));
    assert.match(schema, new RegExp(needle));
  }
  assert.match(router, /sla,/);
  assert.ok(AUTOMATION_TRIGGERS.includes('sla_at_risk'));
  assert.ok(AUTOMATION_TRIGGERS.includes('sla_breached'));
});

test('validateMeeting supports unified deal/account/contact targets and rejects targetless meetings', () => {
  const dealId = '88888888-0001-4888-8888-000000000001';
  const valid = validateMeeting({
    deal_id: dealId,
    title: 'Proposal Review',
    date_time: '2026-12-30T10:00:00Z',
    end_time: '2026-12-30T11:00:00Z',
  });
  assert.equal(valid.deal_id, dealId);
  assert.throws(
    () => validateMeeting({
      title: 'Orphan Meeting',
      date_time: '2026-12-30T10:00:00Z',
    }),
    error => error.code === 'validation_error' && /at least one related/.test(error.details?.[0]?.message || ''),
  );
});

test('validateInvoice accepts optional unified account_id and contact_id links', () => {
  const invoice = validateInvoice({
    customer_id: '99999999-0001-4999-8999-000000000001',
    account_id: '55555555-0001-4555-8555-000000000001',
    contact_id: '66666666-0001-4666-8666-000000000001',
    invoice_date: '2026-12-27',
    due_date: '2027-01-11',
    items: [{ description: 'Advisory Retainer', quantity: 1, rate: 500000 }],
  });
  assert.equal(invoice.account_id, '55555555-0001-4555-8555-000000000001');
  assert.equal(invoice.contact_id, '66666666-0001-4666-8666-000000000001');
});

test('RevenueWorkspace eliminates window.prompt and resets selected document on tab switch', () => {
  assert.doesNotMatch(revenueUi, /window\.prompt/);
  assert.match(revenueUi, /ReasonDialog/);
  assert.match(revenueUi, /setSelected\(null\)/);
});
