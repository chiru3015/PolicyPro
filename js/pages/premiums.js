// Premium ledger: billing status by policy plus every simulated transaction.

import { listPolicies } from '../store.js';
import { pageHeader, badge, icon, emptyState, bindActions, requestRefresh, toast } from '../ui.js';
import { PREMIUM_TONE } from '../constants.js';
import { openPaymentModal } from '../actions.js';
import { escapeHtml, fmtMoney, fmtDate, debounce, sum, sortBy } from '../utils.js';

function payments() {
  return listPolicies().flatMap((policy) =>
    (policy.premium.paymentHistory || []).map((payment) => ({ policy, payment }))
  );
}

export function render() {
  const policies = listPolicies();
  const collected = sum(payments(), (item) => item.payment.status === 'Paid' ? item.payment.amount : 0);
  const outstanding = sum(policies, (policy) =>
    ['Pending', 'Overdue'].includes(policy.premium.status) ? policy.premium.amount : 0
  );
  const overdue = policies.filter((policy) => policy.premium.status === 'Overdue').length;

  return `${pageHeader({
    eyebrow: 'Billing',
    title: 'Premiums',
    subtitle: 'Track billing status and simulated payments across the portfolio.',
    actions: `<button type="button" class="btn btn--primary" data-action="record">${icon('plus', 16)} Record payment</button>`
  })}

  <section class="stats-grid stats-grid--compact" aria-label="Premium summary">
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--success">${icon('check', 18)}</span><span class="stat-label">Collected</span></div><strong class="stat-value">${escapeHtml(fmtMoney(collected))}</strong><span class="stat-note">From paid transactions</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--warning">${icon('clock', 18)}</span><span class="stat-label">Outstanding</span></div><strong class="stat-value">${escapeHtml(fmtMoney(outstanding))}</strong><span class="stat-note">Pending and overdue premiums</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--danger">${icon('alert', 18)}</span><span class="stat-label">Overdue policies</span></div><strong class="stat-value">${overdue}</strong><span class="stat-note">Need follow-up</span></div>
  </section>

  <section class="card filter-card" aria-label="Premium filters">
    <div class="filter-grid filter-grid--three">
      <div class="field field--search"><label for="prem-search">Search</label>
        <div class="input-with-icon">${icon('search', 17)}<input id="prem-search" type="search" data-filter="search" placeholder="Policy number or holder" autocomplete="off" /></div>
      </div>
      <div class="field"><label for="prem-status">Payment status</label>
        <select id="prem-status" data-filter="status"><option value="">All statuses</option>${['Paid', 'Pending', 'Overdue', 'Not Due'].map((s) => `<option value="${s}">${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label for="prem-sort">Sort by</label>
        <select id="prem-sort" data-filter="sort"><option value="dueDate">Due date</option><option value="amount">Premium amount</option><option value="holder">Holder name</option></select>
      </div>
    </div>
    <div class="filter-foot"><span class="result-count" data-role="count"></span><button type="button" class="btn btn--ghost btn--sm" data-action="clear">${icon('refresh', 14)} Clear filters</button></div>
  </section>

  <section class="card table-card" id="prem-results" aria-live="polite"></section>

  <section class="card table-card">
    <div class="card-head"><div><h2>Payment history</h2><p class="card-subtitle">All simulated transactions, most recent first</p></div></div>
    ${payments().length ? `<div class="table-scroll"><table class="data-table">
      <thead><tr><th>Date</th><th>Policy</th><th>Holder</th><th>Method</th><th>Amount</th><th>Status</th><th>Note</th></tr></thead>
      <tbody>${sortBy(payments(), (item) => item.payment.date, 'desc').map(({ policy, payment }) => `<tr>
        <td data-label="Date">${escapeHtml(fmtDate(payment.date))}</td>
        <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
        <td data-label="Holder">${escapeHtml(policy.holder.name)}</td>
        <td data-label="Method">${escapeHtml(payment.method)}</td>
        <td data-label="Amount">${escapeHtml(fmtMoney(payment.amount, true))}</td>
        <td data-label="Status">${badge(payment.status, PREMIUM_TONE[payment.status] || 'neutral')}</td>
        <td data-label="Note">${escapeHtml(payment.note || '—')}</td>
      </tr>`).join('')}</tbody></table></div>` : emptyState({ title: 'No payments recorded', message: 'Record a simulated payment to build the ledger.', iconName: 'wallet' })}
  </section>

  <div class="notice notice--info">${icon('info', 18)}<div>All payments are <strong>simulated demonstration entries</strong>. No real transactions or integrations are involved.</div></div>`;
}

function rowsHTML(rows) {
  if (!rows.length) {
    return emptyState({ title: 'No matching premiums', message: 'Try changing the search term or payment status filter.', iconName: 'wallet' });
  }
  return `<div class="table-scroll"><table class="data-table">
    <thead><tr><th>Policy</th><th>Holder</th><th>Premium</th><th>Frequency</th><th>Status</th><th>Due date</th><th>Paid to date</th><th class="table-actions-col"><span class="sr-only">Actions</span></th></tr></thead>
    <tbody>${rows.map((policy) => {
      const paid = sum(policy.premium.paymentHistory || [], (p) => p.status === 'Paid' ? p.amount : 0);
      return `<tr>
        <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
        <td data-label="Holder">${escapeHtml(policy.holder.name)}</td>
        <td data-label="Premium">${escapeHtml(fmtMoney(policy.premium.amount))}</td>
        <td data-label="Frequency">${escapeHtml(policy.premium.frequency)}</td>
        <td data-label="Status">${badge(policy.premium.status, PREMIUM_TONE[policy.premium.status] || 'neutral')}</td>
        <td data-label="Due date">${escapeHtml(fmtDate(policy.premium.dueDate))}</td>
        <td data-label="Paid to date">${escapeHtml(fmtMoney(paid))}</td>
        <td class="table-actions-col"><button type="button" class="btn btn--ghost btn--xs" data-action="pay-one" data-id="${escapeHtml(policy.id)}">Record</button></td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
}

export function mount(root) {
  const results = root.querySelector('#prem-results');
  const count = root.querySelector('[data-role="count"]');
  const search = root.querySelector('[data-filter="search"]');
  const status = root.querySelector('[data-filter="status"]');
  const sort = root.querySelector('[data-filter="sort"]');

  function refresh() {
    const term = search.value.trim().toLowerCase();
    const sorters = {
      dueDate: (p) => p.premium.dueDate || '',
      amount: (p) => p.premium.amount || 0,
      holder: (p) => p.holder.name.toLowerCase()
    };
    const rows = sortBy(listPolicies().filter((policy) => {
      const matchesTerm = !term || `${policy.number} ${policy.holder.name}`.toLowerCase().includes(term);
      return matchesTerm && (!status.value || policy.premium.status === status.value);
    }), sorters[sort.value] || sorters.dueDate, sort.value === 'amount' ? 'desc' : 'asc');
    results.innerHTML = rowsHTML(rows);
    count.textContent = `Showing ${rows.length} of ${listPolicies().length} policies`;
  }

  search.addEventListener('input', debounce(refresh, 140));
  status.addEventListener('change', refresh);
  sort.addEventListener('change', refresh);
  root.querySelector('[data-action="clear"]').addEventListener('click', () => {
    search.value = ''; status.value = ''; sort.value = 'dueDate';
    refresh(); toast('Filters cleared', 'info');
  });
  bindActions(root, {
    record: () => openPaymentModal().then((done) => { if (done) requestRefresh(); }),
    'pay-one': (trigger) => openPaymentModal(trigger.dataset.id).then((done) => { if (done) requestRefresh(); })
  });
  refresh();
}
