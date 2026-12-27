import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoApiClient } from '../../src/demo/demo-api-client.js';
import { pageFromPathname, pathForPage } from '../../src/app/routes.js';

test('demo client serves all major CRM endpoints with reconciled GST invoice totals', async () => {
  const client = createDemoApiClient();
  const dashboard = await client.request('/dashboard?trendDays=7');
  assert.equal(dashboard.deals.currency, 'INR');
  assert.ok(dashboard.deals.openPipelineAmount > 0);
  assert.ok(dashboard.sla.breachedCount >= 1);

  const invoices = await client.request('/invoices?pageSize=50');
  assert.ok(invoices.length >= 4);
  for (const inv of invoices) {
    const expectedTotal = Math.round((Number(inv.subtotal) - Number(inv.discount_amount || 0) + Number(inv.tax_amount)) * 100) / 100;
    assert.equal(Number(inv.total_amount), expectedTotal, `invoice ${inv.invoice_number} total must reconcile`);
    const expectedBalance = Math.max(0, Math.round((expectedTotal - Number(inv.amount_paid) - Number(inv.credited_amount || 0)) * 100) / 100);
    assert.equal(Number(inv.balance_due), expectedBalance, `invoice ${inv.invoice_number} balance must reconcile`);
  }

  const sla = await client.request('/sla');
  assert.ok(sla.policies.length === 4);
  assert.ok(sla.summary.breachedDeals.length >= 1);

  const reports = await client.request('/reports?currency=INR&rangeDays=30');
  assert.ok(reports.slaPerformance);
  assert.ok(reports.ownerPerformance.every(row => !String(row.ownerEmail).startsWith('user_')));
});

test('demo client supports session-only mutation and clean reset', async () => {
  const client = createDemoApiClient();
  const initialLeads = await client.request('/leads');
  await client.request('/leads', { method: 'POST', body: { name: 'Temp Demo Lead', email: 'temp@example.test', stage: 'new' } });
  const afterAdd = await client.request('/leads');
  assert.equal(afterAdd.length, initialLeads.length + 1);

  client.reset();
  const afterReset = await client.request('/leads');
  assert.equal(afterReset.length, initialLeads.length);
});

test('demo routes map cleanly without breaking standard route mappings', () => {
  assert.equal(pathForPage('sla'), '/sla');
  assert.equal(pathForPage('sla', { demo: true }), '/demo/sla');
  assert.equal(pageFromPathname('/demo/sales/pipeline'), 'pipeline');
  assert.equal(pageFromPathname('/demo/sla'), 'sla');
  assert.equal(pageFromPathname('/demo'), 'dashboard');
});
