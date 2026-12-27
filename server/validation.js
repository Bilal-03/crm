import { HttpError } from './http.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const LEAD_STAGES = ['new', 'qualified', 'follow-up', 'proposal', 'closed-won', 'closed-lost'];
export const INVOICE_STATUSES = ['draft', 'sent', 'paid', 'overdue', 'partial', 'cancelled', 'void'];
export const QUOTE_STATUSES = ['draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired', 'cancelled'];
export const DEAL_STATUSES = ['open', 'won', 'lost'];
export const FORECAST_CATEGORIES = ['omitted', 'pipeline', 'best_case', 'commit', 'closed'];
export const ACTIVITY_TYPES = ['task', 'call', 'meeting', 'email', 'note', 'follow_up', 'other'];
export const ACTIVITY_PRIORITIES = ['low', 'normal', 'high', 'urgent'];
export const PRODUCTIVITY_RESOURCES = ['leads', 'contacts', 'accounts', 'deals', 'activities', 'invoices'];

export function validateLead(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 160, trim: true }));
  assign(result, 'company', nullableString(input, 'company', 160));
  assign(result, 'email', email(input, 'email', { required: !partial }));
  assign(result, 'phone', nullableString(input, 'phone', 40));
  assign(result, 'source', nullableString(input, 'source', 80));
  assign(result, 'stage', enumeration(input, 'stage', LEAD_STAGES, { defaultValue: partial ? undefined : 'new' }));
  assign(result, 'notes', notes(input.notes));
  assign(result, 'reminders', reminders(input.reminders));
  assign(result, 'quote_items', quoteItems(input.quote_items));

  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateMeeting(body, { partial = false, current = null } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'lead_id', uuid(input, 'lead_id', { nullable: true }));
  assign(result, 'deal_id', uuid(input, 'deal_id', { nullable: true }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'contact_id', uuid(input, 'contact_id', { nullable: true }));
  assign(result, 'title', string(input, 'title', { required: !partial, min: 1, max: 200, trim: true }));
  assign(result, 'date_time', dateTime(input, 'date_time', { required: !partial }));
  assign(result, 'end_time', nullableDateTime(input, 'end_time'));
  assign(result, 'notes', nullableString(input, 'notes', 10_000));

  if (!partial && !result.lead_id && !result.deal_id && !result.account_id && !result.contact_id) {
    invalid('lead_id', 'at least one related lead, deal, account, or contact is required');
  }

  const start = result.date_time ?? current?.date_time;
  const end = Object.prototype.hasOwnProperty.call(result, 'end_time') ? result.end_time : current?.end_time;
  if (start && end && new Date(end).getTime() <= new Date(start).getTime()) {
    invalid('end_time', 'must be after date_time');
  }

  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateActivity(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'lead_id', uuid(input, 'lead_id', { nullable: true }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'contact_id', uuid(input, 'contact_id', { nullable: true }));
  assign(result, 'deal_id', uuid(input, 'deal_id', { nullable: true }));
  assign(result, 'type', string(input, 'type', { min: 1, max: 80, trim: true, required: !partial }));
  assign(result, 'subject', nullableString(input, 'subject', 200));
  assign(result, 'description', nullableString(input, 'description', 10_000));
  assign(result, 'message', nullableString(input, 'message', 2_000));
  assign(result, 'due_at', nullableDateTime(input, 'due_at'));
  assign(result, 'completed_at', nullableDateTime(input, 'completed_at'));
  assign(result, 'completed', boolean(input, 'completed'));
  assign(result, 'priority', enumeration(input, 'priority', ACTIVITY_PRIORITIES, { defaultValue: partial ? undefined : 'normal' }));
  assign(result, 'owner_user_id', nullableString(input, 'owner_user_id', 256));
  assign(result, 'outcome', nullableString(input, 'outcome', 500));

  if (!partial && !result.subject && !result.message) invalid('subject', 'or message is required');
  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateRecordNote(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};
  assign(result, 'lead_id', uuid(input, 'lead_id', { nullable: true }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'contact_id', uuid(input, 'contact_id', { nullable: true }));
  assign(result, 'deal_id', uuid(input, 'deal_id', { nullable: true }));
  assign(result, 'body', string(input, 'body', { min: 1, max: 20_000, trim: true, required: !partial }));
  if (!partial) {
    const targets = ['lead_id', 'account_id', 'contact_id', 'deal_id'].filter(key => result[key]);
    if (targets.length !== 1) invalid('target', 'exactly one record target is required');
  }
  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateSavedView(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};
  assign(result, 'resource', enumeration(input, 'resource', PRODUCTIVITY_RESOURCES, { defaultValue: partial ? undefined : 'activities' }));
  assign(result, 'name', string(input, 'name', { min: 1, max: 120, trim: true, required: !partial }));
  assign(result, 'filters', jsonObject(input, 'filters', { defaultValue: partial ? undefined : {} }));
  assign(result, 'columns', jsonArray(input, 'columns', { defaultValue: partial ? undefined : [], max: 50 }));
  assign(result, 'sort', jsonObject(input, 'sort', { defaultValue: partial ? undefined : {} }));
  assign(result, 'is_shared', boolean(input, 'is_shared', partial ? undefined : false));
  assign(result, 'is_pinned', boolean(input, 'is_pinned', partial ? undefined : false));
  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateBulkAssignment(body) {
  const input = object(body);
  const resource = enumeration(input, 'resource', PRODUCTIVITY_RESOURCES, { defaultValue: 'leads' });
  if (!Array.isArray(input.ids) || input.ids.length < 1 || input.ids.length > 100) {
    invalid('ids', 'must contain between 1 and 100 record IDs');
  }
  const ids = [...new Set(input.ids)];
  if (ids.length !== input.ids.length) invalid('ids', 'must not contain duplicate IDs');
  ids.forEach((id, index) => {
    if (typeof id !== 'string' || !UUID_PATTERN.test(id)) invalid(`ids[${index}]`, 'must be a valid UUID');
  });
  const ownerUserId = string(input, 'owner_user_id', { required: true, min: 1, max: 256, trim: true });
  return { resource, ids, owner_user_id: ownerUserId };
}

export function validateImportRequest(body) {
  const input = object(body);
  const resource = enumeration(input, 'resource', ['leads', 'contacts', 'accounts', 'customers'], { defaultValue: 'leads' });
  const mode = enumeration(input, 'mode', ['preview', 'dry_run', 'import'], { defaultValue: 'preview' });
  if (!Array.isArray(input.rows) || input.rows.length < 1 || input.rows.length > 1_000) {
    invalid('rows', 'must contain between 1 and 1,000 rows');
  }
  const mapping = input.mapping === undefined ? {} : jsonObject(input, 'mapping');
  return { resource, mode, rows: input.rows, mapping };
}

export function validateMergeRequest(body) {
  const input = object(body);
  const resource = enumeration(input, 'resource', ['leads', 'contacts', 'accounts', 'customers'], { defaultValue: 'leads' });
  const survivorId = uuid(input, 'survivor_id', { required: true });
  if (!Array.isArray(input.duplicate_ids) || input.duplicate_ids.length < 1 || input.duplicate_ids.length > 50) {
    invalid('duplicate_ids', 'must contain between 1 and 50 record IDs');
  }
  const duplicateIds = [...new Set(input.duplicate_ids)];
  if (duplicateIds.some(id => typeof id !== 'string' || !UUID_PATTERN.test(id))) invalid('duplicate_ids', 'must contain valid UUIDs');
  if (duplicateIds.includes(survivorId)) invalid('duplicate_ids', 'cannot include the survivor');
  return { resource, survivor_id: survivorId, duplicate_ids: duplicateIds };
}

export function validateCustomer(body) {
  const input = object(body);
  return {
    name: string(input, 'name', { required: true, min: 1, max: 160, trim: true }),
    company: nullableString(input, 'company', 160) ?? null,
    email: email(input, 'email', { required: true }),
    phone: nullableString(input, 'phone', 40) ?? null,
  };
}

export function validateAccount(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 200, trim: true }));
  assign(result, 'domain', nullableString(input, 'domain', 255));
  assign(result, 'phone', nullableString(input, 'phone', 40));
  assign(result, 'website', nullableString(input, 'website', 500));
  assign(result, 'industry', nullableString(input, 'industry', 120));
  assign(result, 'owner_user_id', nullableString(input, 'owner_user_id', 256));

  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateContact(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 200, trim: true }));
  assign(result, 'title', nullableString(input, 'title', 160));
  assign(result, 'email', nullableEmail(input, 'email'));
  assign(result, 'phone', nullableString(input, 'phone', 40));
  assign(result, 'owner_user_id', nullableString(input, 'owner_user_id', 256));

  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateEmailTemplate(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};
  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 120, trim: true }));
  assign(result, 'subject', string(input, 'subject', { required: !partial, min: 1, max: 200, trim: true }));
  assign(result, 'body_text', string(input, 'body_text', { required: !partial, min: 1, max: 20_000, trim: true }));
  assign(result, 'body_html', nullableString(input, 'body_html', 100_000));
  assign(result, 'is_active', boolean(input, 'is_active'));
  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateOutboundMessage(body) {
  const input = object(body);
  const result = {
    recipient: email(input, 'recipient', { required: true }),
    subject: string(input, 'subject', { required: true, min: 1, max: 200, trim: true }),
    body_text: string(input, 'body_text', { required: true, min: 1, max: 20_000, trim: true }),
    idempotency_key: string(input, 'idempotency_key', { required: true, min: 8, max: 128, trim: true }),
  };
  assign(result, 'body_html', nullableString(input, 'body_html', 100_000));
  assign(result, 'template_id', uuid(input, 'template_id', { nullable: true }));
  assign(result, 'retry_of_id', uuid(input, 'retry_of_id', { nullable: true }));
  for (const field of ['lead_id', 'account_id', 'contact_id', 'deal_id']) {
    assign(result, field, uuid(input, field, { nullable: true }));
  }
  if (!/^[A-Za-z0-9._:-]+$/.test(result.idempotency_key)) {
    invalid('idempotency_key', 'may contain only letters, numbers, dot, underscore, colon and hyphen');
  }
  const targets = ['lead_id', 'account_id', 'contact_id', 'deal_id'].filter(field => result[field]);
  if (targets.length !== 1) invalid('target', 'exactly one lead, account, contact or deal is required');
  return result;
}

export function validateSalesGoal(body) {
  const input = object(body);
  const scope = enumeration(input, 'scope', ['team', 'owner']);
  const metric = enumeration(input, 'metric', ['won_revenue', 'collected_revenue', 'deals_won']);
  const result = {
    name: string(input, 'name', { required: true, min: 1, max: 160, trim: true }),
    scope: scope || invalid('scope', 'is required'),
    metric: metric || invalid('metric', 'is required'),
    target_value: number(input, 'target_value', { min: 0.01, max: 100_000_000_000 }),
    period_start: date(input, 'period_start', { required: true }),
    period_end: date(input, 'period_end', { required: true }),
  };
  const goalCurrency = currency(input, 'currency');
  if (!goalCurrency) invalid('currency', 'is required');
  result.currency = goalCurrency;
  result.owner_user_id = nullableString(input, 'owner_user_id', 256) ?? null;
  if (result.target_value === undefined) invalid('target_value', 'is required');
  if (result.period_end < result.period_start) invalid('period_end', 'must be on or after period_start');
  if (result.scope === 'owner' && !result.owner_user_id) invalid('owner_user_id', 'is required for owner goals');
  if (result.scope === 'team' && result.owner_user_id) invalid('owner_user_id', 'must be empty for team goals');
  if (result.metric === 'deals_won' && !Number.isInteger(result.target_value)) invalid('target_value', 'must be a whole number for deals won goals');
  return result;
}

export function validatePipeline(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 160, trim: true }));
  assign(result, 'is_default', boolean(input, 'is_default'));
  requireFieldsForUpdate(result, partial);
  return result;
}

export function validatePipelineStage(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'id', uuid(input, 'id', { nullable: true }));
  assign(result, 'key', string(input, 'key', { required: !partial, min: 1, max: 64, trim: true }));
  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 160, trim: true }));
  assign(result, 'position', integer(input, 'position', { min: 0, max: 1_000_000 }));
  assign(result, 'probability', number(input, 'probability', { min: 0, max: 100 }));
  assign(result, 'color', color(input, 'color'));
  assign(result, 'is_closed_won', boolean(input, 'is_closed_won'));
  assign(result, 'is_closed_lost', boolean(input, 'is_closed_lost'));
  requireFieldsForUpdate(result, partial);
  if (result.is_closed_won && result.is_closed_lost) invalid('stage', 'cannot be both closed-won and closed-lost');
  return result;
}

export function validateDeal(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'name', string(input, 'name', { required: !partial, min: 1, max: 200, trim: true }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'primary_contact_id', uuid(input, 'primary_contact_id', { nullable: true }));
  assign(result, 'owner_user_id', nullableString(input, 'owner_user_id', 256));
  assign(result, 'pipeline_id', uuid(input, 'pipeline_id', { nullable: true }));
  assign(result, 'stage_id', uuid(input, 'stage_id', { nullable: true }));
  assign(result, 'amount', number(input, 'amount', { min: 0, max: 100_000_000_000 }));
  assign(result, 'currency', currency(input, 'currency'));
  assign(result, 'probability', number(input, 'probability', { min: 0, max: 100 }));
  assign(result, 'expected_close_date', nullableDate(input, 'expected_close_date'));
  assign(result, 'actual_close_date', nullableDate(input, 'actual_close_date'));
  assign(result, 'forecast_category', enumeration(input, 'forecast_category', FORECAST_CATEGORIES));
  assign(result, 'lead_source', nullableString(input, 'lead_source', 80));
  assign(result, 'status', enumeration(input, 'status', DEAL_STATUSES));
  assign(result, 'lost_reason', nullableString(input, 'lost_reason', 500));
  assign(result, 'next_activity_date', nullableDate(input, 'next_activity_date'));

  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateLeadConversion(body) {
  const input = object(body);
  const result = {
    lead_id: uuid(input, 'lead_id', { required: true }),
  };
  assign(result, 'name', string(input, 'name', { min: 1, max: 200, trim: true }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'primary_contact_id', uuid(input, 'primary_contact_id', { nullable: true }));
  assign(result, 'pipeline_id', uuid(input, 'pipeline_id', { nullable: true }));
  assign(result, 'stage_id', uuid(input, 'stage_id', { nullable: true }));
  assign(result, 'amount', number(input, 'amount', { min: 0, max: 100_000_000_000 }));
  assign(result, 'currency', currency(input, 'currency'));
  assign(result, 'probability', number(input, 'probability', { min: 0, max: 100 }));
  assign(result, 'expected_close_date', nullableDate(input, 'expected_close_date'));
  assign(result, 'forecast_category', enumeration(input, 'forecast_category', FORECAST_CATEGORIES));
  assign(result, 'lost_reason', nullableString(input, 'lost_reason', 500));
  assign(result, 'next_activity_date', nullableDate(input, 'next_activity_date'));
  return result;
}

export function validateInvoice(body, { partial = false, allowAmountPaid = true } = {}) {
  const input = object(body);
  const result = {};

  assign(result, 'customer_id', uuid(input, 'customer_id', { required: !partial }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'contact_id', uuid(input, 'contact_id', { nullable: true }));
  assign(result, 'deal_id', uuid(input, 'deal_id', { nullable: true }));
  assign(result, 'quote_id', uuid(input, 'quote_id', { nullable: true }));
  assign(result, 'invoice_number', string(input, 'invoice_number', { min: 1, max: 64, trim: true }));
  assign(result, 'invoice_date', date(input, 'invoice_date', { required: !partial }));
  assign(result, 'due_date', date(input, 'due_date', { required: !partial }));
  assign(result, 'status', enumeration(input, 'status', INVOICE_STATUSES, { defaultValue: partial ? undefined : 'draft' }));
  assign(result, 'currency', currency(input, 'currency'));
  assign(result, 'items', invoiceItems(input.items, { required: !partial }));
  assign(result, 'tax_mode', enumeration(input, 'tax_mode', ['exclusive', 'inclusive', 'mixed'], { defaultValue: partial ? undefined : 'exclusive' }));
  assign(result, 'tax_components', taxComponents(input.tax_components));
  assign(result, 'tax_rate', number(input, 'tax_rate', { min: 0, max: 100, defaultValue: partial ? undefined : 0 }));
  assign(result, 'discount_type', enumeration(input, 'discount_type', ['fixed', 'percent'], { defaultValue: partial ? undefined : 'fixed' }));
  assign(result, 'discount_value', number(input, 'discount_value', { min: 0, max: 1_000_000_000, defaultValue: partial ? undefined : 0 }));
  assign(result, 'discount_amount', number(input, 'discount_amount', { min: 0, max: 1_000_000_000, defaultValue: partial ? undefined : 0 }));
  if (allowAmountPaid) {
    assign(result, 'amount_paid', number(input, 'amount_paid', { min: 0, max: 1_000_000_000, defaultValue: partial ? undefined : 0 }));
  } else if (Object.prototype.hasOwnProperty.call(input, 'amount_paid')) {
    invalid('amount_paid', 'cannot be changed while editing an invoice; record a payment instead');
  }
  assign(result, 'notes', nullableString(input, 'notes', 10_000));
  assign(result, 'terms', nullableString(input, 'terms', 10_000));

  requireFieldsForUpdate(result, partial);
  return result;
}

export function validateQuote(body, { partial = false } = {}) {
  const input = object(body);
  const result = {};
  assign(result, 'deal_id', uuid(input, 'deal_id', { required: !partial, nullable: true }));
  assign(result, 'account_id', uuid(input, 'account_id', { nullable: true }));
  assign(result, 'contact_id', uuid(input, 'contact_id', { nullable: true }));
  assign(result, 'issue_date', date(input, 'issue_date', { required: !partial }));
  assign(result, 'expiry_date', nullableDate(input, 'expiry_date'));
  assign(result, 'currency', currency(input, 'currency'));
  assign(result, 'items', quoteLineItems(input.items, { required: !partial }));
  assign(result, 'discount_type', enumeration(input, 'discount_type', ['fixed', 'percent'], { defaultValue: partial ? undefined : 'fixed' }));
  assign(result, 'discount_value', number(input, 'discount_value', { min: 0, max: 1_000_000_000, defaultValue: partial ? undefined : 0 }));
  assign(result, 'tax_components', taxComponents(input.tax_components));
  assign(result, 'notes', nullableString(input, 'notes', 10_000));
  assign(result, 'terms', nullableString(input, 'terms', 10_000));
  if (result.expiry_date && result.issue_date && result.expiry_date < result.issue_date) {
    invalid('expiry_date', 'must be on or after issue_date');
  }
  requireFieldsForUpdate(result, partial);
  return result;
}

export function validatePayment(body) {
  const input = object(body);
  const amount = number(input, 'amount', { min: 0.01, max: 100_000_000_000 });
  if (amount === undefined) invalid('amount', 'is required');
  return {
    invoice_id: uuid(input, 'invoice_id', { required: true }),
    amount,
    currency: currency(input, 'currency'),
    payment_date: date(input, 'payment_date', { required: true }),
    payment_method: nullableString(input, 'payment_method', 80) ?? null,
    transaction_reference: nullableString(input, 'transaction_reference', 200) ?? null,
    notes: nullableString(input, 'notes', 10_000) ?? null,
  };
}

export function validateInvoiceAction(body) {
  const input = object(body);
  const action = enumeration(input, 'action', ['cancel', 'void', 'credit_note'], {});
  if (!action) invalid('action', 'is required');
  const result = {
    invoice_id: uuid(input, 'invoice_id', { required: true }),
    action,
  };
  assign(result, 'reason', nullableString(input, 'reason', 1_000));
  assign(result, 'amount', number(input, 'amount', { min: 0.01, max: 100_000_000_000 }));
  if (['void', 'credit_note'].includes(action) && !result.reason) invalid('reason', 'is required');
  if (action === 'credit_note' && result.amount === undefined) invalid('amount', 'is required');
  return result;
}

export function validateQuoteAction(body) {
  const input = object(body);
  const action = enumeration(input, 'action', ['send', 'view', 'accept', 'reject', 'cancel', 'revise', 'convert_to_invoice'], {});
  if (!action) invalid('action', 'is required');
  const result = {
    quote_id: uuid(input, 'quote_id', { required: true }),
    action,
  };
  assign(result, 'reason', nullableString(input, 'reason', 1_000));
  assign(result, 'customer_id', uuid(input, 'customer_id', { nullable: true }));
  assign(result, 'due_date', nullableDate(input, 'due_date'));
  if (action === 'reject' && !result.reason) invalid('reason', 'is required');
  if (action === 'convert_to_invoice' && (!result.customer_id || !result.due_date)) {
    invalid('conversion', 'customer_id and due_date are required');
  }
  return result;
}

export function validateFinancialSettings(body) {
  const input = object(body);
  const result = {};
  assign(result, 'legal_name', nullableString(input, 'legal_name', 200));
  assign(result, 'billing_email', nullableEmail(input, 'billing_email'));
  assign(result, 'billing_phone', nullableString(input, 'billing_phone', 40));
  assign(result, 'billing_address', jsonObject(input, 'billing_address'));
  assign(result, 'tax_registration_id', nullableString(input, 'tax_registration_id', 120));
  assign(result, 'base_currency', currency(input, 'base_currency'));
  for (const field of ['quote_prefix', 'invoice_prefix', 'credit_note_prefix']) {
    const value = string(input, field, { min: 1, max: 16, trim: true });
    if (value !== undefined && !/^[A-Za-z0-9_-]+$/.test(value)) invalid(field, 'may contain only letters, numbers, hyphens and underscores');
    assign(result, field, value?.toUpperCase());
  }
  assign(result, 'default_quote_terms', nullableString(input, 'default_quote_terms', 10_000));
  assign(result, 'default_invoice_terms', nullableString(input, 'default_invoice_terms', 10_000));
  requireFieldsForUpdate(result, true);
  return result;
}

export function validateBulkLeadOperation(body) {
  const input = object(body);
  const action = enumeration(input, 'action', ['update', 'delete'], { defaultValue: 'update' });
  if (!Array.isArray(input.ids) || input.ids.length < 1 || input.ids.length > 100) {
    invalid('ids', 'must contain between 1 and 100 lead IDs');
  }
  const ids = [...new Set(input.ids)];
  if (ids.length !== input.ids.length) invalid('ids', 'must not contain duplicate IDs');
  ids.forEach((id, index) => {
    if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      invalid(`ids[${index}]`, 'must be a valid UUID');
    }
  });
  const updateInput = action === 'update' ? object(input.updates || {}) : {};
  const stage = action === 'update'
    ? enumeration(updateInput, 'stage', LEAD_STAGES)
    : undefined;
  if (action === 'update' && stage === undefined) invalid('updates.stage', 'is required');
  return { action, ids, stage };
}

export function calculateInvoiceTotals(items, taxRate = 0, discountAmount = 0, amountPaid = 0) {
  const subtotalCents = items.reduce((sum, item) => {
    return sum + Math.round(item.quantity * item.rate * 100);
  }, 0);
  const taxCents = Math.round(subtotalCents * taxRate / 100);
  const discountCents = Math.round(discountAmount * 100);
  const totalCents = Math.max(0, subtotalCents + taxCents - discountCents);
  const paidCents = Math.min(Math.round(amountPaid * 100), totalCents);

  return {
    subtotal: subtotalCents / 100,
    tax_amount: taxCents / 100,
    total_amount: totalCents / 100,
    amount_paid: paidCents / 100,
    balance_due: (totalCents - paidCents) / 100,
  };
}

function object(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid('body', 'must be a JSON object');
  }
  return value;
}

function string(input, field, { required = false, min = 0, max, trim = false } = {}) {
  if (!(field in input) || input[field] === undefined) {
    if (required) invalid(field, 'is required');
    return undefined;
  }
  if (typeof input[field] !== 'string') invalid(field, 'must be a string');
  const value = trim ? input[field].trim() : input[field];
  if (value.length < min) invalid(field, `must contain at least ${min} character(s)`);
  if (max && value.length > max) invalid(field, `must contain at most ${max} characters`);
  return value;
}

function nullableString(input, field, max) {
  if (!(field in input) || input[field] === undefined) return undefined;
  if (input[field] === null || input[field] === '') return null;
  return string(input, field, { max, trim: true });
}

function email(input, field, { required = false } = {}) {
  const value = string(input, field, { required, min: required ? 3 : 0, max: 320, trim: true });
  if (value === undefined) return undefined;
  const normalized = value.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) invalid(field, 'must be a valid email address');
  return normalized;
}

function nullableEmail(input, field) {
  if (!(field in input) || input[field] === undefined) return undefined;
  if (input[field] === null || input[field] === '') return null;
  return email(input, field, { required: true });
}

function uuid(input, field, { required = false, nullable = false } = {}) {
  if (!(field in input) || input[field] === undefined) {
    if (required) invalid(field, 'is required');
    return undefined;
  }
  if (nullable && (input[field] === null || input[field] === '')) return null;
  const value = input[field];
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    invalid(field, 'must be a valid UUID');
  }
  return value;
}

function enumeration(input, field, allowed, { defaultValue } = {}) {
  if (!(field in input) || input[field] === undefined) return defaultValue;
  if (!allowed.includes(input[field])) invalid(field, `must be one of: ${allowed.join(', ')}`);
  return input[field];
}

function date(input, field, { required = false } = {}) {
  const value = string(input, field, { required });
  if (value === undefined) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    invalid(field, 'must be a valid date in YYYY-MM-DD format');
  }
  return value;
}

function nullableDate(input, field) {
  if (!(field in input) || input[field] === undefined) return undefined;
  if (input[field] === null || input[field] === '') return null;
  return date(input, field, { required: true });
}

function dateTime(input, field, { required = false } = {}) {
  const value = string(input, field, { required, max: 64 });
  if (value === undefined) return undefined;
  if (Number.isNaN(Date.parse(value))) invalid(field, 'must be a valid ISO-8601 date-time');
  return new Date(value).toISOString();
}

function nullableDateTime(input, field) {
  if (!(field in input) || input[field] === undefined) return undefined;
  if (input[field] === null || input[field] === '') return null;
  return dateTime(input, field, { required: true });
}

function number(input, field, { min, max, defaultValue } = {}) {
  if (!(field in input) || input[field] === undefined) return defaultValue;
  const value = Number(input[field]);
  if (!Number.isFinite(value)) invalid(field, 'must be a finite number');
  if (min !== undefined && value < min) invalid(field, `must be at least ${min}`);
  if (max !== undefined && value > max) invalid(field, `must be at most ${max}`);
  return value;
}

function integer(input, field, { min, max, defaultValue } = {}) {
  if (!(field in input) || input[field] === undefined) return defaultValue;
  const value = Number(input[field]);
  if (!Number.isInteger(value)) invalid(field, 'must be an integer');
  if (min !== undefined && value < min) invalid(field, `must be at least ${min}`);
  if (max !== undefined && value > max) invalid(field, `must be at most ${max}`);
  return value;
}

function boolean(input, field, defaultValue) {
  if (!(field in input) || input[field] === undefined) return defaultValue;
  if (typeof input[field] !== 'boolean') invalid(field, 'must be a boolean');
  return input[field];
}

function currency(input, field) {
  if (!(field in input) || input[field] === undefined) return undefined;
  if (typeof input[field] !== 'string' || !/^[A-Za-z]{3}$/.test(input[field].trim())) {
    invalid(field, 'must be a three-letter currency code');
  }
  return input[field].trim().toUpperCase();
}

function color(input, field) {
  if (!(field in input) || input[field] === undefined) return undefined;
  const value = string(input, field, { min: 4, max: 16, trim: true });
  if (!/^#[0-9a-f]{3,8}$/i.test(value)) invalid(field, 'must be a hexadecimal color');
  return value.toUpperCase();
}

function notes(value) {
  if (value === undefined) return undefined;
  const entries = boundedArray(value, 'notes', 100);
  return entries.map(entry => {
    const input = object(entry);
    return {
      id: uuid(input, 'id', { required: true }),
      text: string(input, 'text', { required: true, min: 1, max: 4_000, trim: true }),
      timestamp: dateTime(input, 'timestamp', { required: true }),
    };
  });
}

function reminders(value) {
  if (value === undefined) return undefined;
  return boundedArray(value, 'reminders', 100).map(entry => {
    const input = object(entry);
    return {
      id: uuid(input, 'id', { required: true }),
      date: date(input, 'date', { required: true }),
      note: string(input, 'note', { required: true, min: 1, max: 1_000, trim: true }),
      createdAt: dateTime(input, 'createdAt', { required: true }),
      completed: input.completed === true,
    };
  });
}

function quoteItems(value) {
  if (value === undefined) return undefined;
  return boundedArray(value, 'quote_items', 100).map(entry => {
    const input = object(entry);
    const quantity = number(input, 'quantity', { min: 0, max: 1_000_000 });
    const price = number(input, 'price', { min: 0, max: 1_000_000_000 });
    if (quantity === undefined) invalid('quote_items.quantity', 'is required');
    if (price === undefined) invalid('quote_items.price', 'is required');
    return {
      description: string(input, 'description', { required: true, min: 1, max: 500, trim: true }),
      quantity,
      price,
    };
  });
}

function invoiceItems(value, { required = false } = {}) {
  if (value === undefined) {
    if (required) invalid('items', 'is required');
    return undefined;
  }
  const items = boundedArray(value, 'items', 100);
  if (items.length === 0) invalid('items', 'must contain at least one item');
  return items.map(entry => {
    const input = object(entry);
    const quantity = number(input, 'quantity', { min: 0.0001, max: 1_000_000 });
    const rateField = input.rate === undefined && input.unit_price !== undefined ? 'unit_price' : 'rate';
    const rate = number(input, rateField, { min: 0, max: 1_000_000_000 });
    if (quantity === undefined) invalid('items.quantity', 'is required');
    if (rate === undefined) invalid('items.rate', 'or unit_price is required');
    return {
      description: string(input, 'description', { required: true, min: 1, max: 500, trim: true }),
      quantity,
      rate,
      amount: Math.round(quantity * rate * 100) / 100,
    };
  });
}

function quoteLineItems(value, { required = false } = {}) {
  if (value === undefined) {
    if (required) invalid('items', 'is required');
    return undefined;
  }
  const items = boundedArray(value, 'items', 100);
  if (items.length === 0) invalid('items', 'must contain at least one item');
  return items.map(entry => {
    const input = object(entry);
    const quantity = number(input, 'quantity', { min: 0.0001, max: 1_000_000 });
    const unitPrice = number(input, 'unit_price', { min: 0, max: 1_000_000_000 });
    if (quantity === undefined) invalid('items.quantity', 'is required');
    if (unitPrice === undefined) invalid('items.unit_price', 'is required');
    return {
      description: string(input, 'description', { required: true, min: 1, max: 500, trim: true }),
      quantity,
      unit_price: unitPrice,
    };
  });
}

function taxComponents(value) {
  if (value === undefined) return undefined;
  return boundedArray(value, 'tax_components', 10).map(entry => {
    const input = object(entry);
    const rate = number(input, 'rate', { min: 0, max: 100 });
    if (rate === undefined) invalid('tax_components.rate', 'is required');
    return {
      name: string(input, 'name', { required: true, min: 1, max: 120, trim: true }),
      rate,
      inclusive: boolean(input, 'inclusive', false),
    };
  });
}

function boundedArray(value, field, max) {
  if (!Array.isArray(value)) invalid(field, 'must be an array');
  if (value.length > max) invalid(field, `must contain at most ${max} items`);
  return value;
}

function jsonObject(input, field, { defaultValue } = {}) {
  if (!(field in input) || input[field] === undefined) return defaultValue;
  if (!input[field] || typeof input[field] !== 'object' || Array.isArray(input[field])) {
    invalid(field, 'must be a JSON object');
  }
  return input[field];
}

function jsonArray(input, field, { defaultValue, max = 100 } = {}) {
  if (!(field in input) || input[field] === undefined) return defaultValue;
  return boundedArray(input[field], field, max);
}

function assign(target, key, value) {
  if (value !== undefined) target[key] = value;
}

function requireFieldsForUpdate(result, partial) {
  if (partial && Object.keys(result).length === 0) invalid('body', 'must include at least one supported field');
}

function invalid(field, message) {
  throw new HttpError(400, 'validation_error', 'Request validation failed.', [{ field, message }]);
}
