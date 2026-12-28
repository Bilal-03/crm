import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoApiClient } from '../../src/demo/demo-api-client.js';
import { DEMO_USER } from '../../src/demo/demo-data.js';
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

test('demo identity uses Bilal Choudhary and Choudhary Advisory Group with no stale branding', async () => {
  assert.equal(DEMO_USER.id, 'demo-bilal');
  assert.equal(DEMO_USER.fullName, 'Bilal Choudhary');
  assert.equal(DEMO_USER.primaryEmailAddress.emailAddress, 'bilal@choudharyadvisory.example.test');

  const client = createDemoApiClient();
  const team = await client.request('/team');
  assert.equal(team.workspace.name, 'Choudhary Advisory Group (Demo)');
  assert.equal(team.workspace.legal_name, 'Choudhary Advisory Group LLP');
  assert.equal(team.workspace.tax_registration_id, '09AABCC1234F1Z5');
  assert.equal(team.members.length, 4);
  assert.ok(team.members.every(m => m.email.endsWith('@choudharyadvisory.example.test')));
  assert.ok(team.members.every(m => Boolean(m.display_name)));

  const ownerReport = await client.request('/reports?currency=INR&owner=me');
  assert.ok(ownerReport.metrics.openDeals >= 1);

  const payloads = await Promise.all([
    Promise.resolve(team),
    client.request('/reports?currency=INR&rangeDays=30'),
    client.request('/goals'),
    client.request('/email-templates'),
    client.request('/notifications'),
    client.request('/automations'),
  ]);
  const serialized = JSON.stringify(payloads);
  assert.doesNotMatch(serialized, /ananya|vanguard|09AABCV/i);
});
