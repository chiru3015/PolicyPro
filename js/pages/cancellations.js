// Cancellation register with recorded reasons and effective dates.

import { listPolicies } from '../store.js';
import { pageHeader, icon, emptyState, bindActions, requestRefresh } from '../ui.js';
import { openCancellationModal } from '../actions.js';
import { escapeHtml, fmtMoney, fmtDate, sortBy, groupCount } from '../utils.js';

export function render() {
  const policies = listPolicies();
  const records = sortBy(
    policies.filter((policy) => policy.status === 'Cancelled')
      .map((policy) => ({ policy, cancellation: policy.cancellations?.[0] }))
      .filter((item) => item.cancellation),
    (item) => item.cancellation.effectiveDate, 'desc'
  );
  const reasons = groupCount(records, (item) => item.cancellation.reason);
  const lostPremium = records.reduce((total, item) => total + Number(item.policy.premium.amount || 0), 0);

  return `${pageHeader({
    eyebrow: 'Lifecycle management',
    title: 'Cancellations',
    subtitle: 'Review cancelled policies and the reasons recorded at cancellation.',
    actions: `<button type="button" class="btn btn--primary" data-action="cancel">${icon('x-circle', 16)} Cancel a policy</button>`
  })}

  <section class="stats-grid stats-grid--compact" aria-label="Cancellation summary">
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--danger">${icon('x-circle', 18)}</span><span class="stat-label">Cancelled policies</span></div><strong class="stat-value">${records.length}</strong><span class="stat-note">Recorded in the register</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--warning">${icon('alert', 18)}</span><span class="stat-label">Most common reason</span></div><strong class="stat-value">${escapeHtml(Object.entries(reasons).sort((a, b) => b[1] - a[1])[0]?.[0] || '—')}</strong><span class="stat-note">Based on recorded reasons</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--info">${icon('wallet', 18)}</span><span class="stat-label">Premium value cancelled</span></div><strong class="stat-value">${escapeHtml(fmtMoney(lostPremium))}</strong><span class="stat-note">Annualised premium of cancelled cover</span></div>
  </section>

  <section class="card table-card">
    <div class="card-head"><div><h2>Cancellation register</h2><p class="card-subtitle">Each entry links back to the full policy record</p></div></div>
    ${records.length ? `<div class="table-scroll"><table class="data-table">
      <thead><tr><th>Policy</th><th>Holder</th><th>Reason</th><th>Effective date</th><th>Premium</th><th>Notes</th></tr></thead>
      <tbody>${records.map(({ policy, cancellation }) => `<tr>
        <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
        <td data-label="Holder">${escapeHtml(policy.holder.name)}</td>
        <td data-label="Reason">${escapeHtml(cancellation.reason)}</td>
        <td data-label="Effective date">${escapeHtml(fmtDate(cancellation.effectiveDate))}</td>
        <td data-label="Premium">${escapeHtml(fmtMoney(policy.premium.amount))}</td>
        <td data-label="Notes">${escapeHtml(cancellation.note || '—')}</td>
      </tr>`).join('')}</tbody></table></div>` : emptyState({ title: 'No cancellations recorded', message: 'When a policy is cancelled, its reason and effective date will appear here.', iconName: 'x-circle' })}
  </section>

  <div class="notice notice--warning">${icon('alert', 18)}<div>Cancelling a policy changes its status permanently in this workspace. Confirm the details carefully before proceeding.</div></div>`;
}

export function mount(root) {
  bindActions(root, {
    cancel: () => openCancellationModal().then((done) => { if (done) requestRefresh(); })
  });
}
