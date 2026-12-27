export function formatDate(value, fallback = '—') {
  if (!value) return fallback;
  const raw = value instanceof Date ? value.toISOString() : String(value);
  // Treat pure YYYY-MM-DD strings as calendar dates without timezone drift.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/.exec(raw);
  const parsed = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(raw);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value, fallback = '—') {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatMoney(value, currency = 'INR', { maximumFractionDigits = 0 } = {}) {
  const amount = Number(value || 0);
  const code = String(currency || 'INR').toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits,
      minimumFractionDigits: maximumFractionDigits > 0 ? Math.min(2, maximumFractionDigits) : 0,
    }).format(amount);
  } catch {
    return `${code} ${amount.toLocaleString(locale, { maximumFractionDigits })}`;
  }
}

export function formatMemberLabel(memberOrEmail, fallback = 'Workspace Member') {
  if (!memberOrEmail) return fallback;
  if (typeof memberOrEmail === 'string') {
    if (memberOrEmail.includes('@')) return memberOrEmail;
    if (memberOrEmail.startsWith('user_')) return fallback;
    return memberOrEmail;
  }
  if (memberOrEmail.email && memberOrEmail.email.includes('@')) return memberOrEmail.email;
  if (memberOrEmail.display_name) return memberOrEmail.display_name;
  const id = String(memberOrEmail.user_id || memberOrEmail.owner_user_id || '');
  if (!id || id.startsWith('user_')) return fallback;
  return id;
}

export function toLocalDateTimeInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function exportToCSV(data, filename) {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(header => {
      const value = row[header] ?? '';
      const escaped = String(value).replace(/"/g, '""');
      return `"${escaped}"`;
    }).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
