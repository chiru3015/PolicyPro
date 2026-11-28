// Small, dependency-free helpers used throughout the application.

export function escapeHtml(value) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const moneyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
});

const moneyPreciseFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function fmtMoney(value, precise = false) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return (precise ? moneyPreciseFormatter : moneyFormatter).format(number);
}

export function fmtNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat('en-US').format(number) : '—';
}

// Parse "YYYY-MM-DD" as a local date. Using `new Date('YYYY-MM-DD')` would
// shift the day for users behind UTC, which breaks renewal calculations.
export function parseISO(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toISO(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function addDaysISO(iso, days) {
  const date = parseISO(iso) || new Date();
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function addMonthsISO(iso, months) {
  const date = parseISO(iso) || new Date();
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toISO(date);
}

export function addYearsISO(iso, years) {
  return addMonthsISO(iso, years * 12);
}

// Whole days from `from` to `to`; positive when `to` is in the future.
export function daysBetween(fromISO, toISO) {
  const from = parseISO(fromISO);
  const to = parseISO(toISO);
  if (!from || !to) return 0;
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

export function fmtDate(iso, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const date = parseISO(iso);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-US', options).format(date);
}

export function relativeDate(iso) {
  const diff = daysBetween(todayISO(), iso);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 0 && diff <= 30) return `In ${diff} days`;
  if (diff < 0 && diff >= -30) return `${Math.abs(diff)} days ago`;
  return fmtDate(iso);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
}

export function isValidDate(iso) {
  const date = parseISO(iso);
  return Boolean(date) && toISO(date) === iso;
}

export function sortBy(items, key, direction = 'asc') {
  const factor = direction === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const left = typeof key === 'function' ? key(a) : a[key];
    const right = typeof key === 'function' ? key(b) : b[key];
    if (left === right) return 0;
    if (left === undefined || left === null) return 1;
    if (right === undefined || right === null) return -1;
    return (left > right ? 1 : -1) * factor;
  });
}

export function groupCount(items, keyFn) {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

export function sum(items, valueFn) {
  return items.reduce((total, item) => total + (Number(valueFn(item)) || 0), 0);
}

export function initials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function downloadCSV(filename, rows) {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  const header = Object.keys(rows[0]);
  const quote = (value) => {
    const text = value === undefined || value === null ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [header.map(quote).join(','), ...rows.map((row) => header.map((key) => quote(row[key])).join(','))].join('\r\n');
  // BOM keeps spreadsheet apps from misreading non-ASCII holder names.
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function debounce(fn, wait = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function bindActions(root, handlers) {
  if (!root) return;
  root.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-action]');
    if (!trigger || !root.contains(trigger)) return;
    const handler = handlers[trigger.dataset.action];
    if (handler) handler(trigger, event);
  });
}
