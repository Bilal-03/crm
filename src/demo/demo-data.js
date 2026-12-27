import { DEFAULT_CONSULTING_SLA_POLICIES } from '../../server/sla.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function isoOffset(msOffset, base = Date.now()) {
  return new Date(base + msOffset).toISOString();
}

function dateOffset(daysOffset, base = Date.now()) {
  return new Date(base + daysOffset * DAY).toISOString().slice(0, 10);
}

export const DEMO_WORKSPACE_ID = '11111111-1111-4111-8111-111111111111';
export const DEMO_PIPELINE_ID = '22222222-2222-4222-8222-222222222222';

export const DEMO_USER = Object.freeze({
  id: 'demo-ananya',
  fullName: 'Ananya Verma',
  primaryEmailAddress: { emailAddress: 'ananya.verma@vanguardadvisory.example.test' },
  role: 'owner',
});

export function createDemoState(nowMs = Date.now()) {
  const members = [
    { user_id: 'demo-ananya', email: 'ananya.verma@vanguardadvisory.example.test', display_name: 'Ananya Verma', role: 'owner', created_at: isoOffset(-180 * DAY, nowMs) },
    { user_id: 'demo-rohan', email: 'rohan.mehta@vanguardadvisory.example.test', display_name: 'Rohan Mehta', role: 'admin', created_at: isoOffset(-150 * DAY, nowMs) },
    { user_id: 'demo-priya', email: 'priya.nair@vanguardadvisory.example.test', display_name: 'Priya Nair', role: 'member', created_at: isoOffset(-120 * DAY, nowMs) },
    { user_id: 'demo-kabir', email: 'kabir.singh@vanguardadvisory.example.test', display_name: 'Kabir Singh', role: 'member', created_at: isoOffset(-90 * DAY, nowMs) },
  ];

  const workspace = {
    id: DEMO_WORKSPACE_ID,
    owner_user_id: 'demo-ananya',
    name: 'Vanguard Advisory Group (Demo)',
    base_currency: 'INR',
    timezone: 'Asia/Kolkata',
    role: 'owner',
    legal_name: 'Vanguard Advisory Group LLP',
    billing_email: 'billing@vanguardadvisory.example.test',
    billing_phone: '+91 120 400 8821',
    billing_address: { line1: 'Tower B, Sector 62', city: 'Noida, Uttar Pradesh 201309', country: 'India' },
    tax_registration_id: '09AABCV1234F1Z5',
    quote_prefix: 'QUO',
    invoice_prefix: 'INV',
    credit_note_prefix: 'CRN',
    default_quote_terms: 'Valid for 30 days. 50% milestone advance upon SOW sign-off. GST applicable as per place of supply.',
    default_invoice_terms: 'Net 15 from invoice date via NEFT / RTGS / UPI or wire transfer.',
  };

  const stages = [
    { id: '33333333-0001-4333-8333-000000000001', workspace_id: DEMO_WORKSPACE_ID, pipeline_id: DEMO_PIPELINE_ID, key: 'new', name: 'New Lead', position: 10, probability: 10, color: '#0284C7', is_closed_won: false, is_closed_lost: false },
    { id: '33333333-0002-4333-8333-000000000002', workspace_id: DEMO_WORKSPACE_ID, pipeline_id: DEMO_PIPELINE_ID, key: 'qualified', name: 'Qualified', position: 20, probability: 25, color: '#0F766E', is_closed_won: false, is_closed_lost: false },
    { id: '33333333-0003-4333-8333-000000000003', workspace_id: DEMO_WORKSPACE_ID, pipeline_id: DEMO_PIPELINE_ID, key: 'follow-up', name: 'Follow-up', position: 30, probability: 45, color: '#D97706', is_closed_won: false, is_closed_lost: false },
    { id: '33333333-0004-4333-8333-000000000004', workspace_id: DEMO_WORKSPACE_ID, pipeline_id: DEMO_PIPELINE_ID, key: 'proposal', name: 'Proposal', position: 40, probability: 70, color: '#0891B2', is_closed_won: false, is_closed_lost: false },
    { id: '33333333-0005-4333-8333-000000000005', workspace_id: DEMO_WORKSPACE_ID, pipeline_id: DEMO_PIPELINE_ID, key: 'closed-won', name: 'Closed Won', position: 50, probability: 100, color: '#059669', is_closed_won: true, is_closed_lost: false },
    { id: '33333333-0006-4333-8333-000000000006', workspace_id: DEMO_WORKSPACE_ID, pipeline_id: DEMO_PIPELINE_ID, key: 'closed-lost', name: 'Closed Lost', position: 60, probability: 0, color: '#DC2626', is_closed_won: false, is_closed_lost: true },
  ];

  const pipelines = [{
    id: DEMO_PIPELINE_ID,
    workspace_id: DEMO_WORKSPACE_ID,
    name: 'B2B Advisory & Systems Pipeline',
    is_default: true,
    stages,
  }];

  const slaPolicies = stages.filter(s => !s.is_closed_won && !s.is_closed_lost).map((stage, idx) => {
    const preset = DEFAULT_CONSULTING_SLA_POLICIES[stage.key];
    return {
      id: `44444444-000${idx + 1}-4444-8444-00000000000${idx + 1}`,
      workspace_id: DEMO_WORKSPACE_ID,
      pipeline_id: DEMO_PIPELINE_ID,
      pipeline_name: pipelines[0].name,
      stage_id: stage.id,
      stage_key: stage.key,
      stage_name: stage.name,
      stage_position: stage.position,
      stage_color: stage.color,
      name: preset.name,
      first_response_hours: preset.first_response_hours,
      max_stage_hours: preset.max_stage_hours,
      follow_up_cadence_hours: preset.follow_up_cadence_hours,
      escalate_to_role: preset.escalate_to_role,
      auto_create_reminder: preset.auto_create_reminder,
      is_active: true,
      created_by: 'demo-ananya',
      updated_by: 'demo-ananya',
      created_at: isoOffset(-60 * DAY, nowMs),
      updated_at: isoOffset(-10 * DAY, nowMs),
    };
  });

  const accounts = [
    { id: '55555555-0001-4555-8555-000000000001', name: 'Meridian Logistics Pvt Ltd', domain: 'meridianlogistics.example.test', industry: 'Supply Chain & Logistics', phone: '+91 120 555 0101', website: 'https://meridianlogistics.example.test', owner_user_id: 'demo-rohan', created_at: isoOffset(-75 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs) },
    { id: '55555555-0002-4555-8555-000000000002', name: 'Solstice MedTech India', domain: 'solsticemedtech.example.test', industry: 'Healthcare Devices', phone: '+91 124 555 0120', website: 'https://solsticemedtech.example.test', owner_user_id: 'demo-priya', created_at: isoOffset(-68 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs) },
    { id: '55555555-0003-4555-8555-000000000003', name: 'Crestline Manufacturing Ltd', domain: 'crestlinemfg.example.test', industry: 'Industrial Manufacturing', phone: '+91 11 555 0144', website: 'https://crestlinemfg.example.test', owner_user_id: 'demo-ananya', created_at: isoOffset(-60 * DAY, nowMs), updated_at: isoOffset(-3 * DAY, nowMs) },
    { id: '55555555-0004-4555-8555-000000000004', name: 'Northbridge Retail Tech', domain: 'northbridgeretail.example.test', industry: 'Omnichannel Retail', phone: '+91 80 555 0175', website: 'https://northbridgeretail.example.test', owner_user_id: 'demo-kabir', created_at: isoOffset(-50 * DAY, nowMs), updated_at: isoOffset(-4 * DAY, nowMs) },
    { id: '55555555-0005-4555-8555-000000000005', name: 'Arbor Cloud Systems', domain: 'arborcloud.example.test', industry: 'Enterprise SaaS', phone: '+91 20 555 0188', website: 'https://arborcloud.example.test', owner_user_id: 'demo-rohan', created_at: isoOffset(-42 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs) },
    { id: '55555555-0006-4555-8555-000000000006', name: 'Kaveri Agro Exports', domain: 'kaveriagro.example.test', industry: 'Agri & Commodities', phone: '+91 22 555 0199', website: 'https://kaveriagro.example.test', owner_user_id: 'demo-priya', created_at: isoOffset(-38 * DAY, nowMs), updated_at: isoOffset(-5 * DAY, nowMs) },
    { id: '55555555-0007-4555-8555-000000000007', name: 'Helios Energy Consulting', domain: 'heliosenergy.example.test', industry: 'Renewables', phone: '+91 40 555 0162', website: 'https://heliosenergy.example.test', owner_user_id: 'demo-kabir', created_at: isoOffset(-25 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs) },
    { id: '55555555-0008-4555-8555-000000000008', name: 'BluePeak SaaS Inc.', domain: 'bluepeaksaas.example.test', industry: 'B2B FinTech (Global)', phone: '+1 415 555 0149', website: 'https://bluepeaksaas.example.test', owner_user_id: 'demo-ananya', created_at: isoOffset(-30 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs) },
  ];

  const contacts = [
    { id: '66666666-0001-4666-8666-000000000001', account_id: accounts[0].id, name: 'Vikram Deshmukh', title: 'VP Operations', email: 'vikram.d@meridianlogistics.example.test', phone: '+91 98100 10001', owner_user_id: 'demo-rohan', updated_at: isoOffset(-2 * DAY, nowMs) },
    { id: '66666666-0002-4666-8666-000000000002', account_id: accounts[0].id, name: 'Neha Kulkarni', title: 'Finance Controller', email: 'neha.k@meridianlogistics.example.test', phone: '+91 98100 10002', owner_user_id: 'demo-rohan', updated_at: isoOffset(-4 * DAY, nowMs) },
    { id: '66666666-0003-4666-8666-000000000003', account_id: accounts[1].id, name: 'Dr. Meera Iyer', title: 'Head of Strategy', email: 'meera.iyer@solsticemedtech.example.test', phone: '+91 98100 10003', owner_user_id: 'demo-priya', updated_at: isoOffset(-1 * DAY, nowMs) },
    { id: '66666666-0004-4666-8666-000000000004', account_id: accounts[2].id, name: 'Rajeev Malhotra', title: 'Chief Operating Officer', email: 'rajeev.m@crestlinemfg.example.test', phone: '+91 98100 10004', owner_user_id: 'demo-ananya', updated_at: isoOffset(-3 * DAY, nowMs) },
    { id: '66666666-0005-4666-8666-000000000005', account_id: accounts[3].id, name: 'Siddharth Rao', title: 'Director RevOps', email: 'sid.rao@northbridgeretail.example.test', phone: '+91 98100 10005', owner_user_id: 'demo-kabir', updated_at: isoOffset(-2 * DAY, nowMs) },
    { id: '66666666-0006-4666-8666-000000000006', account_id: accounts[4].id, name: 'Kavya Sharma', title: 'VP Sales', email: 'kavya.s@arborcloud.example.test', phone: '+91 98100 10006', owner_user_id: 'demo-rohan', updated_at: isoOffset(-1 * DAY, nowMs) },
    { id: '66666666-0007-4666-8666-000000000007', account_id: accounts[5].id, name: 'Arjun Patel', title: 'Managing Director', email: 'arjun.p@kaveriagro.example.test', phone: '+91 98100 10007', owner_user_id: 'demo-priya', updated_at: isoOffset(-5 * DAY, nowMs) },
    { id: '66666666-0008-4666-8666-000000000008', account_id: accounts[6].id, name: 'Tanvi Joshi', title: 'Program Lead', email: 'tanvi.j@heliosenergy.example.test', phone: '+91 98100 10008', owner_user_id: 'demo-kabir', updated_at: isoOffset(-1 * DAY, nowMs) },
    { id: '66666666-0009-4666-8666-000000000009', account_id: accounts[7].id, name: 'Daniel Brooks', title: 'VP Business Systems', email: 'daniel.b@bluepeaksaas.example.test', phone: '+1 415 555 0192', owner_user_id: 'demo-ananya', updated_at: isoOffset(-1 * DAY, nowMs) },
    { id: '66666666-0010-4666-8666-000000000010', account_id: accounts[2].id, name: 'Pooja Sethi', title: 'IT Systems Manager', email: 'pooja.s@crestlinemfg.example.test', phone: '+91 98100 10010', owner_user_id: 'demo-ananya', updated_at: isoOffset(-6 * DAY, nowMs) },
    { id: '66666666-0011-4666-8666-000000000011', account_id: accounts[4].id, name: 'Nikhil Bhatia', title: 'CFO', email: 'nikhil.b@arborcloud.example.test', phone: '+91 98100 10011', owner_user_id: 'demo-rohan', updated_at: isoOffset(-3 * DAY, nowMs) },
    { id: '66666666-0012-4666-8666-000000000012', account_id: accounts[1].id, name: 'Shreya Banerjee', title: 'Procurement Lead', email: 'shreya.b@solsticemedtech.example.test', phone: '+91 98100 10012', owner_user_id: 'demo-priya', updated_at: isoOffset(-2 * DAY, nowMs) },
  ];

  const leads = [
    { id: '77777777-0001-4777-8777-000000000001', name: 'Raghav Khanna', company: 'Zenith Pharma Distribution', email: 'raghav@zenithpharma.example.test', phone: '+91 98111 20001', source: 'LinkedIn', stage: 'new', created_at: isoOffset(-30 * HOUR, nowMs), updated_at: isoOffset(-20 * HOUR, nowMs), notes: [{ id: 'n1', text: 'Requested CRM discovery scoping for 25-rep field team.', timestamp: isoOffset(-20 * HOUR, nowMs) }], reminders: [{ id: 'rem-1', date: dateOffset(0, nowMs), note: 'Send discovery questionnaire', createdAt: isoOffset(-20 * HOUR, nowMs), completed: false }], quote_items: [{ description: 'CRM Process Discovery Workshop', quantity: 1, price: 250000 }] },
    { id: '77777777-0002-4777-8777-000000000002', name: 'Aditi Rao', company: 'Prism EdTech Labs', email: 'aditi@prismedtech.example.test', phone: '+91 98111 20002', source: 'Referral', stage: 'qualified', created_at: isoOffset(-6 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs), notes: [{ id: 'n2', text: 'Strong sponsor fit; needs B2B institutional pipeline redesign.', timestamp: isoOffset(-1 * DAY, nowMs) }], reminders: [], quote_items: [] },
    { id: '77777777-0003-4777-8777-000000000003', name: 'Harsh Vardhan', company: 'Orion Freight Networks', email: 'harsh@orionfreight.example.test', phone: '+91 98111 20003', source: 'Inbound Web', stage: 'follow-up', created_at: isoOffset(-11 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs), notes: [], reminders: [{ id: 'rem-2', date: dateOffset(-2, nowMs), note: 'Follow up on quote-to-cash integration checklist', createdAt: isoOffset(-5 * DAY, nowMs), completed: false }], quote_items: [] },
    { id: '77777777-0004-4777-8777-000000000004', name: 'Maya Kapoor', company: 'Cedar Diagnostics', email: 'maya@cedardiag.example.test', phone: '+91 98111 20004', source: 'Partner', stage: 'proposal', created_at: isoOffset(-18 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs), notes: [], reminders: [], quote_items: [] },
    { id: '77777777-0005-4777-8777-000000000005', name: 'Karan Oberoi', company: 'Atlas Cold Chain', email: 'karan@atlascold.example.test', phone: '+91 98111 20005', source: 'Event', stage: 'new', created_at: isoOffset(-62 * HOUR, nowMs), updated_at: isoOffset(-62 * HOUR, nowMs), notes: [], reminders: [], quote_items: [] },
    { id: '77777777-0006-4777-8777-000000000006', name: 'Sonia Gupta', company: 'LoomCraft Textiles', email: 'sonia@loomcraft.example.test', phone: '+91 98111 20006', source: 'LinkedIn', stage: 'qualified', created_at: isoOffset(-9 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs), notes: [], reminders: [], quote_items: [] },
    { id: '77777777-0007-4777-8777-000000000007', name: 'Devika Menon', company: 'Aurelia Hospitality', email: 'devika@aureliahosp.example.test', phone: '+91 98111 20007', source: 'Referral', stage: 'closed-won', created_at: isoOffset(-34 * DAY, nowMs), updated_at: isoOffset(-8 * DAY, nowMs), won_at: isoOffset(-8 * DAY, nowMs), notes: [], reminders: [], quote_items: [] },
    { id: '77777777-0008-4777-8777-000000000008', name: 'Sameer Qureshi', company: 'MetroPack Industries', email: 'sameer@metropack.example.test', phone: '+91 98111 20008', source: 'Inbound Web', stage: 'closed-lost', created_at: isoOffset(-29 * DAY, nowMs), updated_at: isoOffset(-10 * DAY, nowMs), lost_at: isoOffset(-10 * DAY, nowMs), notes: [], reminders: [], quote_items: [] },
  ];

  // Deals engineered to showcase On Track, At Risk (>=75% elapsed), Breached (>100%), Won & Lost.
  const deals = [
    {
      id: '88888888-0001-4888-8888-000000000001',
      name: 'Meridian RevOps & Pipeline Redesign',
      account_id: accounts[0].id,
      primary_contact_id: contacts[0].id,
      owner_user_id: 'demo-rohan',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[3].id, // Proposal (240h SLA)
      amount: 1250000, currency: 'INR', probability: 70, forecast_category: 'commit',
      lead_source: 'Referral', status: 'open',
      expected_close_date: dateOffset(14, nowMs), next_activity_date: dateOffset(1, nowMs),
      stage_entered_at: isoOffset(-195 * HOUR, nowMs), // At risk (~81% of 240h)
      sla_due_at: isoOffset(45 * HOUR, nowMs),
      created_at: isoOffset(-24 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs),
    },
    {
      id: '88888888-0002-4888-8888-000000000002',
      name: 'Solstice Distributor CRM Rollout',
      account_id: accounts[1].id,
      primary_contact_id: contacts[2].id,
      owner_user_id: 'demo-priya',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[2].id, // Follow-up (168h SLA)
      amount: 850000, currency: 'INR', probability: 45, forecast_category: 'best_case',
      lead_source: 'LinkedIn', status: 'open',
      expected_close_date: dateOffset(25, nowMs), next_activity_date: dateOffset(-2, nowMs),
      stage_entered_at: isoOffset(-206 * HOUR, nowMs), // Breached (+38h overdue!)
      sla_due_at: isoOffset(-38 * HOUR, nowMs),
      created_at: isoOffset(-19 * DAY, nowMs), updated_at: isoOffset(-5 * DAY, nowMs),
    },
    {
      id: '88888888-0003-4888-8888-000000000003',
      name: 'Crestline ERP-to-CRM Order Sync Spec',
      account_id: accounts[2].id,
      primary_contact_id: contacts[3].id,
      owner_user_id: 'demo-ananya',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[1].id, // Qualified (120h SLA)
      amount: 680000, currency: 'INR', probability: 25, forecast_category: 'pipeline',
      lead_source: 'Referral', status: 'open',
      expected_close_date: dateOffset(35, nowMs), next_activity_date: dateOffset(2, nowMs),
      stage_entered_at: isoOffset(-48 * HOUR, nowMs), // On track (40%)
      sla_due_at: isoOffset(72 * HOUR, nowMs),
      created_at: isoOffset(-9 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs),
    },
    {
      id: '88888888-0004-4888-8888-000000000004',
      name: 'Northbridge Field Sales SLA Audit',
      account_id: accounts[3].id,
      primary_contact_id: contacts[4].id,
      owner_user_id: 'demo-kabir',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[0].id, // New Lead (48h SLA)
      amount: 420000, currency: 'INR', probability: 10, forecast_category: 'pipeline',
      lead_source: 'Inbound Web', status: 'open',
      expected_close_date: dateOffset(40, nowMs), next_activity_date: null,
      stage_entered_at: isoOffset(-64 * HOUR, nowMs), // Breached (+16h overdue!)
      sla_due_at: isoOffset(-16 * HOUR, nowMs),
      created_at: isoOffset(-3 * DAY, nowMs), updated_at: isoOffset(-3 * DAY, nowMs),
    },
    {
      id: '88888888-0005-4888-8888-000000000005',
      name: 'Arbor Cloud Quote-to-Cash Blueprint',
      account_id: accounts[4].id,
      primary_contact_id: contacts[5].id,
      owner_user_id: 'demo-rohan',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[3].id, // Proposal (240h SLA)
      amount: 940000, currency: 'INR', probability: 70, forecast_category: 'commit',
      lead_source: 'Partner', status: 'open',
      expected_close_date: dateOffset(10, nowMs), next_activity_date: dateOffset(1, nowMs),
      stage_entered_at: isoOffset(-96 * HOUR, nowMs), // On track (40%)
      sla_due_at: isoOffset(144 * HOUR, nowMs),
      created_at: isoOffset(-16 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs),
    },
    {
      id: '88888888-0006-4888-8888-000000000006',
      name: 'Kaveri Export Pipeline Enablement',
      account_id: accounts[5].id,
      primary_contact_id: contacts[6].id,
      owner_user_id: 'demo-priya',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[1].id, // Qualified (120h SLA)
      amount: 360000, currency: 'INR', probability: 25, forecast_category: 'pipeline',
      lead_source: 'Event', status: 'open',
      expected_close_date: dateOffset(28, nowMs), next_activity_date: dateOffset(0, nowMs),
      stage_entered_at: isoOffset(-98 * HOUR, nowMs), // At risk (82%)
      sla_due_at: isoOffset(22 * HOUR, nowMs),
      created_at: isoOffset(-11 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs),
    },
    {
      id: '88888888-0007-4888-8888-000000000007',
      name: 'Helios Partner Lead Routing Setup',
      account_id: accounts[6].id,
      primary_contact_id: contacts[7].id,
      owner_user_id: 'demo-kabir',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[0].id, // New Lead (48h SLA)
      amount: 350000, currency: 'INR', probability: 10, forecast_category: 'pipeline',
      lead_source: 'LinkedIn', status: 'open',
      expected_close_date: dateOffset(45, nowMs), next_activity_date: dateOffset(1, nowMs),
      stage_entered_at: isoOffset(-38 * HOUR, nowMs), // At risk (79%)
      sla_due_at: isoOffset(10 * HOUR, nowMs),
      created_at: isoOffset(-2 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs),
    },
    {
      id: '88888888-0008-4888-8888-000000000008',
      name: 'BluePeak Global Business Systems Advisory',
      account_id: accounts[7].id,
      primary_contact_id: contacts[8].id,
      owner_user_id: 'demo-ananya',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[2].id, // Follow-up (168h SLA)
      amount: 42000, currency: 'USD', probability: 45, forecast_category: 'best_case',
      lead_source: 'Partner', status: 'open',
      expected_close_date: dateOffset(18, nowMs), next_activity_date: dateOffset(2, nowMs),
      stage_entered_at: isoOffset(-50 * HOUR, nowMs), // On track (30%)
      sla_due_at: isoOffset(118 * HOUR, nowMs),
      created_at: isoOffset(-12 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs),
    },
    {
      id: '88888888-0009-4888-8888-000000000009',
      name: 'Meridian Warehouse Onboarding Retainer',
      account_id: accounts[0].id,
      primary_contact_id: contacts[1].id,
      owner_user_id: 'demo-rohan',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[4].id, // Won
      amount: 720000, currency: 'INR', probability: 100, forecast_category: 'closed',
      lead_source: 'Referral', status: 'won',
      expected_close_date: dateOffset(-12, nowMs), actual_close_date: dateOffset(-12, nowMs),
      stage_entered_at: isoOffset(-12 * DAY, nowMs), sla_due_at: null,
      created_at: isoOffset(-34 * DAY, nowMs), updated_at: isoOffset(-12 * DAY, nowMs),
    },
    {
      id: '88888888-0010-4888-8888-000000000010',
      name: 'Crestline Sales Playbook Implementation',
      account_id: accounts[2].id,
      primary_contact_id: contacts[9].id,
      owner_user_id: 'demo-ananya',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[4].id, // Won
      amount: 540000, currency: 'INR', probability: 100, forecast_category: 'closed',
      lead_source: 'Inbound Web', status: 'won',
      expected_close_date: dateOffset(-5, nowMs), actual_close_date: dateOffset(-5, nowMs),
      stage_entered_at: isoOffset(-5 * DAY, nowMs), sla_due_at: null,
      created_at: isoOffset(-26 * DAY, nowMs), updated_at: isoOffset(-5 * DAY, nowMs),
    },
    {
      id: '88888888-0011-4888-8888-000000000011',
      name: 'Arbor Cloud Phase 1 Discovery',
      account_id: accounts[4].id,
      primary_contact_id: contacts[10].id,
      owner_user_id: 'demo-rohan',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[4].id, // Won
      amount: 310000, currency: 'INR', probability: 100, forecast_category: 'closed',
      lead_source: 'Partner', status: 'won',
      expected_close_date: dateOffset(-20, nowMs), actual_close_date: dateOffset(-20, nowMs),
      stage_entered_at: isoOffset(-20 * DAY, nowMs), sla_due_at: null,
      created_at: isoOffset(-39 * DAY, nowMs), updated_at: isoOffset(-20 * DAY, nowMs),
    },
    {
      id: '88888888-0012-4888-8888-000000000012',
      name: 'Kaveri Legacy CRM Migration',
      account_id: accounts[5].id,
      primary_contact_id: contacts[6].id,
      owner_user_id: 'demo-priya',
      pipeline_id: DEMO_PIPELINE_ID,
      stage_id: stages[5].id, // Lost
      amount: 490000, currency: 'INR', probability: 0, forecast_category: 'omitted',
      lead_source: 'Event', status: 'lost', lost_reason: 'Deferred ERP migration to next fiscal year',
      expected_close_date: dateOffset(-8, nowMs), actual_close_date: dateOffset(-8, nowMs),
      stage_entered_at: isoOffset(-8 * DAY, nowMs), sla_due_at: null,
      created_at: isoOffset(-31 * DAY, nowMs), updated_at: isoOffset(-8 * DAY, nowMs),
    },
  ];

  const customers = [
    { id: '99999999-0001-4999-8999-000000000001', name: 'Meridian Logistics Pvt Ltd', company: 'Meridian Logistics Pvt Ltd', email: 'neha.k@meridianlogistics.example.test', phone: '+91 120 555 0101', created_at: isoOffset(-45 * DAY, nowMs) },
    { id: '99999999-0002-4999-8999-000000000002', name: 'Crestline Manufacturing Ltd', company: 'Crestline Manufacturing Ltd', email: 'rajeev.m@crestlinemfg.example.test', phone: '+91 11 555 0144', created_at: isoOffset(-32 * DAY, nowMs) },
    { id: '99999999-0003-4999-8999-000000000003', name: 'Arbor Cloud Systems', company: 'Arbor Cloud Systems', email: 'nikhil.b@arborcloud.example.test', phone: '+91 20 555 0188', created_at: isoOffset(-25 * DAY, nowMs) },
    { id: '99999999-0004-4999-8999-000000000004', name: 'BluePeak SaaS Inc.', company: 'BluePeak SaaS Inc.', email: 'daniel.b@bluepeaksaas.example.test', phone: '+1 415 555 0149', created_at: isoOffset(-15 * DAY, nowMs) },
  ];

  const quotes = [
    {
      id: 'aaaa1111-0001-4aaa-8aaa-000000000001', quote_number: 'QUO-2026-00014', version: 2,
      deal_id: deals[0].id, deal_name: deals[0].name, status: 'sent', currency: 'INR',
      issue_date: dateOffset(-6, nowMs), expiry_date: dateOffset(24, nowMs),
      items: [{ description: 'RevOps Architecture & Pipeline Redesign', quantity: 1, unit_price: 850000 }, { description: 'Team Enablement & SLA Playbook', quantity: 1, unit_price: 400000 }],
      subtotal: 1250000, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      tax_components: [{ name: 'CGST', rate: 9, inclusive: false, amount: 112500 }, { name: 'SGST', rate: 9, inclusive: false, amount: 112500 }],
      tax_amount: 225000, total_amount: 1475000, terms: workspace.default_quote_terms,
      created_at: isoOffset(-6 * DAY, nowMs), updated_at: isoOffset(-4 * DAY, nowMs),
    },
    {
      id: 'aaaa1111-0002-4aaa-8aaa-000000000002', quote_number: 'QUO-2026-00015', version: 1,
      deal_id: deals[4].id, deal_name: deals[4].name, status: 'draft', currency: 'INR',
      issue_date: dateOffset(-3, nowMs), expiry_date: dateOffset(27, nowMs),
      items: [{ description: 'Quote-to-Cash Workflow Blueprint', quantity: 1, unit_price: 940000 }],
      subtotal: 940000, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      tax_components: [{ name: 'IGST', rate: 18, inclusive: false, amount: 169200 }],
      tax_amount: 169200, total_amount: 1109200, terms: workspace.default_quote_terms,
      created_at: isoOffset(-3 * DAY, nowMs), updated_at: isoOffset(-3 * DAY, nowMs),
    },
    {
      id: 'aaaa1111-0003-4aaa-8aaa-000000000003', quote_number: 'QUO-2026-00011', version: 1,
      deal_id: deals[8].id, deal_name: deals[8].name, status: 'accepted', currency: 'INR',
      issue_date: dateOffset(-20, nowMs), expiry_date: dateOffset(10, nowMs),
      items: [{ description: 'Warehouse Onboarding Retainer (Q3)', quantity: 1, unit_price: 720000 }],
      subtotal: 720000, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      tax_components: [{ name: 'CGST', rate: 9, inclusive: false, amount: 64800 }, { name: 'SGST', rate: 9, inclusive: false, amount: 64800 }],
      tax_amount: 129600, total_amount: 849600, terms: workspace.default_quote_terms,
      created_at: isoOffset(-20 * DAY, nowMs), updated_at: isoOffset(-12 * DAY, nowMs),
    },
    {
      id: 'aaaa1111-0004-4aaa-8aaa-000000000004', quote_number: 'QUO-2026-00012', version: 1,
      deal_id: deals[7].id, deal_name: deals[7].name, status: 'viewed', currency: 'USD',
      issue_date: dateOffset(-4, nowMs), expiry_date: dateOffset(26, nowMs),
      items: [{ description: 'Business Systems Advisory Sprint (Export — Zero-rated GST)', quantity: 1, unit_price: 42000 }],
      subtotal: 42000, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      tax_components: [{ name: 'Export GST (LUT)', rate: 0, inclusive: false, amount: 0 }],
      tax_amount: 0, total_amount: 42000, terms: 'USD wire transfer · Net 15 · Zero-rated export under LUT.',
      created_at: isoOffset(-4 * DAY, nowMs), updated_at: isoOffset(-1 * DAY, nowMs),
    },
  ];

  const invoices = [
    {
      id: 'bbbb1111-0001-4bbb-8bbb-000000000001', invoice_number: 'INV-2026-00101',
      customer_id: customers[0].id, customer_name: customers[0].name, account_id: accounts[0].id, account_name: accounts[0].name,
      deal_id: deals[8].id, deal_name: deals[8].name, quote_id: quotes[2].id, quote_number: quotes[2].quote_number,
      invoice_date: dateOffset(-18, nowMs), due_date: dateOffset(-3, nowMs), status: 'paid', currency: 'INR',
      items: [{ description: 'Warehouse Onboarding Retainer (Q3)', quantity: 1, rate: 720000, amount: 720000 }],
      subtotal: 720000, tax_mode: 'exclusive', tax_rate: 18,
      tax_components: [{ name: 'CGST', rate: 9, inclusive: false, amount: 64800 }, { name: 'SGST', rate: 9, inclusive: false, amount: 64800 }],
      tax_amount: 129600, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      total_amount: 849600, amount_paid: 849600, credited_amount: 0, balance_due: 0,
      sent_at: isoOffset(-18 * DAY, nowMs), paid_at: isoOffset(-11 * DAY, nowMs),
      terms: workspace.default_invoice_terms, created_at: isoOffset(-18 * DAY, nowMs), updated_at: isoOffset(-11 * DAY, nowMs),
    },
    {
      id: 'bbbb1111-0002-4bbb-8bbb-000000000002', invoice_number: 'INV-2026-00102',
      customer_id: customers[1].id, customer_name: customers[1].name, account_id: accounts[2].id, account_name: accounts[2].name,
      deal_id: deals[9].id, deal_name: deals[9].name, quote_id: null,
      invoice_date: dateOffset(-10, nowMs), due_date: dateOffset(5, nowMs), status: 'partial', currency: 'INR',
      items: [{ description: 'Sales Playbook Implementation — Milestone 1 & 2', quantity: 1, rate: 540000, amount: 540000 }],
      subtotal: 540000, tax_mode: 'exclusive', tax_rate: 18,
      tax_components: [{ name: 'CGST', rate: 9, inclusive: false, amount: 48600 }, { name: 'SGST', rate: 9, inclusive: false, amount: 48600 }],
      tax_amount: 97200, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      total_amount: 637200, amount_paid: 318600, credited_amount: 0, balance_due: 318600,
      sent_at: isoOffset(-10 * DAY, nowMs), paid_at: null,
      terms: workspace.default_invoice_terms, created_at: isoOffset(-10 * DAY, nowMs), updated_at: isoOffset(-5 * DAY, nowMs),
    },
    {
      id: 'bbbb1111-0003-4bbb-8bbb-000000000003', invoice_number: 'INV-2026-00103',
      customer_id: customers[2].id, customer_name: customers[2].name, account_id: accounts[4].id, account_name: accounts[4].name,
      deal_id: deals[10].id, deal_name: deals[10].name, quote_id: null,
      invoice_date: dateOffset(-24, nowMs), due_date: dateOffset(-9, nowMs), status: 'overdue', currency: 'INR',
      items: [{ description: 'Phase 1 Discovery & Process Mapping', quantity: 1, rate: 310000, amount: 310000 }],
      subtotal: 310000, tax_mode: 'exclusive', tax_rate: 18,
      tax_components: [{ name: 'IGST', rate: 18, inclusive: false, amount: 55800 }],
      tax_amount: 55800, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      total_amount: 365800, amount_paid: 0, credited_amount: 0, balance_due: 365800,
      sent_at: isoOffset(-24 * DAY, nowMs), paid_at: null,
      terms: workspace.default_invoice_terms, created_at: isoOffset(-24 * DAY, nowMs), updated_at: isoOffset(-9 * DAY, nowMs),
    },
    {
      id: 'bbbb1111-0004-4bbb-8bbb-000000000004', invoice_number: 'INV-2026-00104',
      customer_id: customers[3].id, customer_name: customers[3].name, account_id: accounts[7].id, account_name: accounts[7].name,
      deal_id: deals[7].id, deal_name: deals[7].name, quote_id: null,
      invoice_date: dateOffset(-2, nowMs), due_date: dateOffset(13, nowMs), status: 'draft', currency: 'USD',
      items: [{ description: 'Advisory Discovery Deposit (50%)', quantity: 1, rate: 21000, amount: 21000 }],
      subtotal: 21000, tax_mode: 'exclusive', tax_rate: 0,
      tax_components: [],
      tax_amount: 0, discount_type: 'fixed', discount_value: 0, discount_amount: 0,
      total_amount: 21000, amount_paid: 0, credited_amount: 0, balance_due: 21000,
      sent_at: null, paid_at: null,
      terms: 'Wire transfer · Net 15.', created_at: isoOffset(-2 * DAY, nowMs), updated_at: isoOffset(-2 * DAY, nowMs),
    },
  ];

  const payments = [
    { id: 'cccc1111-0001-4ccc-8ccc-000000000001', invoice_id: invoices[0].id, invoice_number: invoices[0].invoice_number, amount: 424800, currency: 'INR', payment_date: dateOffset(-16, nowMs), payment_method: 'NEFT', transaction_reference: 'UTR-MER-2026081', status: 'settled', created_at: isoOffset(-16 * DAY, nowMs) },
    { id: 'cccc1111-0002-4ccc-8ccc-000000000002', invoice_id: invoices[0].id, invoice_number: invoices[0].invoice_number, amount: 424800, currency: 'INR', payment_date: dateOffset(-11, nowMs), payment_method: 'RTGS', transaction_reference: 'UTR-MER-2026094', status: 'settled', created_at: isoOffset(-11 * DAY, nowMs) },
    { id: 'cccc1111-0003-4ccc-8ccc-000000000003', invoice_id: invoices[1].id, invoice_number: invoices[1].invoice_number, amount: 318600, currency: 'INR', payment_date: dateOffset(-5, nowMs), payment_method: 'NEFT', transaction_reference: 'UTR-CRS-2026112', status: 'settled', created_at: isoOffset(-5 * DAY, nowMs) },
  ];

  const activities = [
    { id: 'dddd1111-0001-4ddd-8ddd-000000000001', type: 'follow_up', subject: 'Follow up with Dr. Meera Iyer on stakeholder matrix', message: 'SLA overdue — share revised scoping timeline.', due_at: isoOffset(-18 * HOUR, nowMs), completed_at: null, completed: false, priority: 'urgent', owner_user_id: 'demo-priya', deal_id: deals[1].id, account_id: accounts[1].id, source_type: 'sla_reminder', created_at: isoOffset(-4 * DAY, nowMs) },
    { id: 'dddd1111-0002-4ddd-8ddd-000000000002', type: 'call', subject: 'First response call — Northbridge Field Sales SLA Audit', message: 'New lead first-response SLA breached (+16h).', due_at: isoOffset(-12 * HOUR, nowMs), completed_at: null, completed: false, priority: 'urgent', owner_user_id: 'demo-kabir', deal_id: deals[3].id, account_id: accounts[3].id, source_type: 'sla_reminder', created_at: isoOffset(-64 * HOUR, nowMs) },
    { id: 'dddd1111-0003-4ddd-8ddd-000000000003', type: 'task', subject: 'Review commercial terms with Vikram Deshmukh', message: 'Confirm proposal GST breakdown & payment milestones.', due_at: isoOffset(3 * HOUR, nowMs), completed_at: null, completed: false, priority: 'high', owner_user_id: 'demo-rohan', deal_id: deals[0].id, account_id: accounts[0].id, created_at: isoOffset(-1 * DAY, nowMs) },
    { id: 'dddd1111-0004-4ddd-8ddd-000000000004', type: 'email', subject: 'Send case study deck to Kavya Sharma', message: 'Share sample B2B quote-to-cash workflow.', due_at: isoOffset(5 * HOUR, nowMs), completed_at: null, completed: false, priority: 'normal', owner_user_id: 'demo-rohan', deal_id: deals[4].id, account_id: accounts[4].id, created_at: isoOffset(-1 * DAY, nowMs) },
    { id: 'dddd1111-0005-4ddd-8ddd-000000000005', type: 'follow_up', subject: 'Prepare workshop agenda for Crestline COO', message: 'Map ERP order handoff touchpoints.', due_at: isoOffset(28 * HOUR, nowMs), completed_at: null, completed: false, priority: 'normal', owner_user_id: 'demo-ananya', deal_id: deals[2].id, account_id: accounts[2].id, created_at: isoOffset(-2 * DAY, nowMs) },
    { id: 'dddd1111-0006-4ddd-8ddd-000000000006', type: 'call', subject: 'Check in with Arjun Patel on budget approval', message: 'At-risk qualified stage SLA (22h left).', due_at: isoOffset(6 * HOUR, nowMs), completed_at: null, completed: false, priority: 'high', owner_user_id: 'demo-priya', deal_id: deals[5].id, account_id: accounts[5].id, source_type: 'sla_reminder', created_at: isoOffset(-2 * DAY, nowMs) },
    { id: 'dddd1111-0007-4ddd-8ddd-000000000007', type: 'task', subject: 'Confirm USD wire instructions with BluePeak', message: 'LUT export compliance note attached.', due_at: isoOffset(48 * HOUR, nowMs), completed_at: null, completed: false, priority: 'normal', owner_user_id: 'demo-ananya', deal_id: deals[7].id, account_id: accounts[7].id, created_at: isoOffset(-1 * DAY, nowMs) },
    { id: 'dddd1111-0008-4ddd-8ddd-000000000008', type: 'call', subject: 'Kickoff call completed — Crestline Playbook', message: 'Signed off milestone schedule.', due_at: isoOffset(-8 * DAY, nowMs), completed_at: isoOffset(-8 * DAY, nowMs), completed: true, priority: 'normal', owner_user_id: 'demo-ananya', deal_id: deals[9].id, account_id: accounts[2].id, created_at: isoOffset(-10 * DAY, nowMs) },
    { id: 'dddd1111-0009-4ddd-8ddd-000000000009', type: 'email', subject: 'Invoice INV-2026-00101 delivered', message: 'Paid in full via two NEFT/RTGS tranches.', due_at: isoOffset(-17 * DAY, nowMs), completed_at: isoOffset(-18 * DAY, nowMs), completed: true, priority: 'normal', owner_user_id: 'demo-rohan', deal_id: deals[8].id, account_id: accounts[0].id, created_at: isoOffset(-18 * DAY, nowMs) },
    { id: 'dddd1111-0010-4ddd-8ddd-000000000010', type: 'follow_up', subject: 'Demo reminder — Kaveri Agro renewal check', message: 'Completed slightly after SLA target.', due_at: isoOffset(-15 * DAY, nowMs), completed_at: isoOffset(-14 * DAY, nowMs), completed: true, priority: 'normal', owner_user_id: 'demo-priya', deal_id: deals[11].id, account_id: accounts[5].id, source_type: 'sla_reminder', created_at: isoOffset(-18 * DAY, nowMs) },
  ];

  const meetings = [
    { id: 'eeee1111-0001-4eee-8eee-000000000001', title: 'Proposal Review — Meridian RevOps', deal_id: deals[0].id, deal_name: deals[0].name, account_id: accounts[0].id, account_name: accounts[0].name, contact_id: contacts[0].id, contact_name: contacts[0].name, lead_id: null, date_time: isoOffset(1 * DAY + 4 * HOUR, nowMs), end_time: isoOffset(1 * DAY + 5 * HOUR, nowMs), notes: 'Walk through SLA rollout timeline and CGST/SGST invoice milestones.', sync_status: 'synced', meeting_url: 'https://meet.google.com/demo-preview-only' },
    { id: 'eeee1111-0002-4eee-8eee-000000000002', title: 'Discovery Workshop — Crestline COO', deal_id: deals[2].id, deal_name: deals[2].name, account_id: accounts[2].id, account_name: accounts[2].name, contact_id: contacts[3].id, contact_name: contacts[3].name, lead_id: null, date_time: isoOffset(3 * DAY, nowMs), end_time: isoOffset(3 * DAY + HOUR, nowMs), notes: 'Document ERP-to-CRM order handoff exceptions.', sync_status: 'local' },
    { id: 'eeee1111-0003-4eee-8eee-000000000003', title: 'Global Systems Architecture Sync — BluePeak', deal_id: deals[7].id, deal_name: deals[7].name, account_id: accounts[7].id, account_name: accounts[7].name, contact_id: contacts[8].id, contact_name: contacts[8].name, lead_id: null, date_time: isoOffset(2 * DAY + 7 * HOUR, nowMs), end_time: isoOffset(2 * DAY + 8 * HOUR, nowMs), notes: 'Align cross-currency reporting rules (USD / INR).', sync_status: 'local' },
    { id: 'eeee1111-0004-4eee-8eee-000000000004', title: 'Past: Executive Readout — Arbor Cloud', deal_id: deals[10].id, deal_name: deals[10].name, account_id: accounts[4].id, account_name: accounts[4].name, contact_id: contacts[10].id, contact_name: contacts[10].name, lead_id: null, date_time: isoOffset(-6 * DAY, nowMs), end_time: isoOffset(-6 * DAY + HOUR, nowMs), notes: 'Completed Phase 1 presentation; follow-up invoice sent.', sync_status: 'synced' },
  ];

  const slaEvents = [
    { id: 'se-1', deal_id: deals[8].id, deal_name: deals[8].name, stage_id: stages[0].id, stage_name: 'New Lead', event_type: 'stage_sla_met', hours_elapsed: 18.5, target_hours: 48, owner_user_id: 'demo-rohan', created_at: isoOffset(-29 * DAY, nowMs) },
    { id: 'se-2', deal_id: deals[8].id, deal_name: deals[8].name, stage_id: stages[1].id, stage_name: 'Qualified', event_type: 'stage_sla_met', hours_elapsed: 84.0, target_hours: 120, owner_user_id: 'demo-rohan', created_at: isoOffset(-24 * DAY, nowMs) },
    { id: 'se-3', deal_id: deals[8].id, deal_name: deals[8].name, stage_id: stages[3].id, stage_name: 'Proposal', event_type: 'stage_sla_met', hours_elapsed: 156.0, target_hours: 240, owner_user_id: 'demo-rohan', created_at: isoOffset(-12 * DAY, nowMs) },
    { id: 'se-4', deal_id: deals[9].id, deal_name: deals[9].name, stage_id: stages[0].id, stage_name: 'New Lead', event_type: 'stage_sla_met', hours_elapsed: 11.2, target_hours: 48, owner_user_id: 'demo-ananya', created_at: isoOffset(-23 * DAY, nowMs) },
    { id: 'se-5', deal_id: deals[9].id, deal_name: deals[9].name, stage_id: stages[1].id, stage_name: 'Qualified', event_type: 'stage_sla_met', hours_elapsed: 96.4, target_hours: 120, owner_user_id: 'demo-ananya', created_at: isoOffset(-15 * DAY, nowMs) },
    { id: 'se-6', deal_id: deals[9].id, deal_name: deals[9].name, stage_id: stages[3].id, stage_name: 'Proposal', event_type: 'stage_sla_met', hours_elapsed: 192.0, target_hours: 240, owner_user_id: 'demo-ananya', created_at: isoOffset(-5 * DAY, nowMs) },
    { id: 'se-7', deal_id: deals[10].id, deal_name: deals[10].name, stage_id: stages[2].id, stage_name: 'Follow-up', event_type: 'stage_sla_met', hours_elapsed: 110.0, target_hours: 168, owner_user_id: 'demo-rohan', created_at: isoOffset(-20 * DAY, nowMs) },
    { id: 'se-8', deal_id: deals[1].id, deal_name: deals[1].name, stage_id: stages[2].id, stage_name: 'Follow-up', event_type: 'stage_sla_breached', hours_elapsed: 206.0, target_hours: 168, owner_user_id: 'demo-priya', created_at: isoOffset(-38 * HOUR, nowMs) },
    { id: 'se-9', deal_id: deals[3].id, deal_name: deals[3].name, stage_id: stages[0].id, stage_name: 'New Lead', event_type: 'stage_sla_breached', hours_elapsed: 64.0, target_hours: 48, owner_user_id: 'demo-kabir', created_at: isoOffset(-16 * HOUR, nowMs) },
    { id: 'se-10', deal_id: deals[11].id, deal_name: deals[11].name, stage_id: stages[2].id, stage_name: 'Follow-up', event_type: 'stage_sla_breached', hours_elapsed: 198.0, target_hours: 168, owner_user_id: 'demo-priya', created_at: isoOffset(-9 * DAY, nowMs) },
  ];

  const automationRules = [
    { id: 'auto-1', name: 'New Lead → First-Response SLA Task', trigger_type: 'lead_created', conditions: { all: [] }, actions: [{ type: 'create_activity', subject: 'First response within 4h SLA', due_in_hours: 4 }], status: 'active', run_count: 14, succeeded_count: 14, failed_count: 0, last_run_at: isoOffset(-20 * HOUR, nowMs), updated_at: isoOffset(-20 * HOUR, nowMs) },
    { id: 'auto-2', name: 'Stage Transition → Follow-up Reminder', trigger_type: 'deal_stage_changed', conditions: { all: [] }, actions: [{ type: 'create_activity', subject: 'Confirm next steps after stage move', due_in_hours: 48 }, { type: 'create_notification', title: 'Deal stage updated' }], status: 'active', run_count: 26, succeeded_count: 25, failed_count: 1, last_run_at: isoOffset(-3 * HOUR, nowMs), updated_at: isoOffset(-3 * HOUR, nowMs) },
    { id: 'auto-3', name: 'SLA Breach → Manager Escalation', trigger_type: 'sla_breached', conditions: { all: [] }, actions: [{ type: 'create_notification', title: 'Stage SLA breached — manager review' }], status: 'active', run_count: 3, succeeded_count: 3, failed_count: 0, last_run_at: isoOffset(-16 * HOUR, nowMs), updated_at: isoOffset(-16 * HOUR, nowMs) },
  ];

  const automationJobs = [
    { id: 'job-1', rule_id: 'auto-3', rule_name: automationRules[2].name, status: 'succeeded', trigger_type: 'sla_breached', entity_type: 'deal', entity_id: deals[3].id, attempts: 1, max_attempts: 3, created_at: isoOffset(-16 * HOUR, nowMs), completed_at: isoOffset(-16 * HOUR, nowMs) },
    { id: 'job-2', rule_id: 'auto-2', rule_name: automationRules[1].name, status: 'succeeded', trigger_type: 'deal_stage_changed', entity_type: 'deal', entity_id: deals[0].id, attempts: 1, max_attempts: 3, created_at: isoOffset(-3 * HOUR, nowMs), completed_at: isoOffset(-3 * HOUR, nowMs) },
    { id: 'job-3', rule_id: 'auto-2', rule_name: automationRules[1].name, status: 'dead_letter', trigger_type: 'deal_stage_changed', entity_type: 'deal', entity_id: deals[1].id, attempts: 3, max_attempts: 3, last_error: 'Simulated transient webhook timeout — safe to retry in demo.', created_at: isoOffset(-2 * DAY, nowMs) },
  ];

  const emailTemplates = [
    { id: 'tpl-1', name: 'Discovery Recap & Next Steps', subject: 'Next steps following our discovery conversation', body_text: 'Hi {{name}},\n\nThank you for sharing your current sales workflow bottlenecks. Attached is the summary of proposed CRM stages, SLA checkpoints, and next steps.\n\nBest regards,\nVanguard Advisory Group', is_active: true },
    { id: 'tpl-2', name: 'Proposal Follow-up (48h SLA)', subject: 'Checking in on your B2B advisory proposal', body_text: 'Hi {{name}},\n\nJust following up to see if your finance or operations stakeholders had questions on scope, GST milestones, or timeline.\n\nBest regards,\nVanguard Advisory Group', is_active: true },
    { id: 'tpl-3', name: 'Overdue Invoice Reminder', subject: 'Friendly reminder: Invoice balance due', body_text: 'Hello Accounts Team,\n\nSharing a quick reminder regarding the pending invoice balance. Please let us know the expected NEFT/RTGS release date.\n\nThank you,\nVanguard Advisory Group', is_active: true },
  ];

  const messages = [
    { id: 'msg-1', recipient: contacts[0].email, subject: 'Meridian RevOps Proposal v2 (QUO-2026-00014)', body_text: 'Please review the updated SOW and GST milestone schedule.', status: 'delivered', provider: 'demo', provider_message_id: 'sim_meridian_01', target: { resource: 'deal', id: deals[0].id, name: deals[0].name }, created_at: isoOffset(-4 * DAY, nowMs) },
    { id: 'msg-2', recipient: contacts[8].email, subject: 'Cross-currency reporting agenda', body_text: 'Looking forward to walking through INR/USD deal forecasting.', status: 'delivered', provider: 'demo', provider_message_id: 'sim_bluepeak_02', target: { resource: 'deal', id: deals[7].id, name: deals[7].name }, created_at: isoOffset(-2 * DAY, nowMs) },
    { id: 'msg-3', recipient: contacts[10].email, subject: 'Reminder: INV-2026-00103 overdue', body_text: 'Following up on ₹3,65,800 pending balance.', status: 'failed', failure_reason: 'Simulated recipient bounce (demo mode — click Retry to test recovery flow).', provider: 'demo', target: { resource: 'account', id: accounts[4].id, name: accounts[4].name }, created_at: isoOffset(-1 * DAY, nowMs) },
  ];

  const goals = [
    {
      id: 'goal-1', name: 'Quarterly Won Advisory Revenue', scope: 'team', owner_user_id: null, owner_email: 'Team',
      metric: 'won_revenue', currency: 'INR', target_value: 2500000,
      period_start: dateOffset(-30, nowMs), period_end: dateOffset(60, nowMs), status: 'active',
    },
    {
      id: 'goal-2', name: 'Collected Cash Target (INR)', scope: 'team', owner_user_id: null, owner_email: 'Team',
      metric: 'collected_revenue', currency: 'INR', target_value: 2000000,
      period_start: dateOffset(-30, nowMs), period_end: dateOffset(60, nowMs), status: 'active',
    },
    {
      id: 'goal-3', name: 'Deals Closed Won', scope: 'owner', owner_user_id: 'demo-rohan', owner_email: 'rohan.mehta@vanguardadvisory.example.test',
      metric: 'deals_won', currency: 'INR', target_value: 4,
      period_start: dateOffset(-30, nowMs), period_end: dateOffset(60, nowMs), status: 'active',
    },
  ];

  const notifications = [
    { id: 'notif-1', type: 'automation', title: 'Stage SLA breached: Solstice Distributor CRM Rollout', body: 'Exceeded 7d Follow-up SLA by 38h. Escalated to Admin.', status: 'unread', created_at: isoOffset(-38 * HOUR, nowMs) },
    { id: 'notif-2', type: 'automation', title: 'Stage SLA breached: Northbridge Field Sales SLA Audit', body: 'Exceeded 48h New Lead SLA by 16h. Owner: kabir.singh@vanguardadvisory.example.test.', status: 'unread', created_at: isoOffset(-16 * HOUR, nowMs) },
    { id: 'notif-3', type: 'failed_sync', title: 'Simulated email bounce: INV-2026-00103', body: 'Retry available inside Communications → Outbound history.', status: 'read', created_at: isoOffset(-1 * DAY, nowMs) },
  ];

  return {
    workspace,
    members,
    pipelines,
    stages,
    slaPolicies,
    slaEvents,
    accounts,
    contacts,
    leads,
    deals,
    customers,
    quotes,
    invoices,
    payments,
    activities,
    meetings,
    automationRules,
    automationJobs,
    emailTemplates,
    messages,
    goals,
    notifications,
    savedViews: [
      { id: 'sv-1', resource: 'activities', name: 'SLA Escalations & Urgent', filters: { bucket: 'overdue' }, is_shared: true, is_pinned: true },
    ],
    financialEvents: [
      { id: 'fe-1', action: 'invoice.paid', entity_type: 'invoice', entity_id: invoices[0].id, created_at: isoOffset(-11 * DAY, nowMs) },
      { id: 'fe-2', action: 'payment.recorded', entity_type: 'payment', entity_id: payments[2].id, created_at: isoOffset(-5 * DAY, nowMs) },
    ],
  };
}
