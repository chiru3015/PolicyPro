// Renewal worklist: policies approaching expiry, simulated reminders and the
// history of completed renewals.

import { listPolicies } from '../store.js';
import { pageHeader, badge, icon, emptyState, bindActions, requestRefresh } from '../ui.js';
import { IN_FORCE_STATUSES, PREMIUM_TONE } from '../constants.js';
import { openRenewalModal, sendReminder } from '../actions.js';
import { escapeHtml, fmtMoney, fmtDate, daysBetween, todayISO, sortBy } from '../utils.js';

export function render() {
  const policies = listPolicies();
  const today = todayISO();
  const inForce = policies.filter((policy) => IN_FORCE_STATUSES.includes(policy.status));
  const upcoming = sortBy(
    inForce.map((policy) => ({ policy, days: daysBetween(today, policy.dates.endDate) }))
      .filter((item) => item.days >= 0 && item.days <= 120),
    (item) => item.policy.dates.endDate
  );
  const due30 = upcoming.filter((item) => item.days <= 30).length;
  const completed = sortBy(
    policies.flatMap((policy) => (policy.renewals || []).map((renewal) => ({ policy, renewal }))),
    (item) => item.renewal.renewedOn, 'desc'
  );

  return `${pageHeader({
    eyebrow: 'Lifecycle management',
    title: 'Renewals',
    subtitle: 'Watch upcoming expirations, simulate reminders and extend policy terms.',
    actions: `<button type="button" class="btn btn--primary" data-action="renew">${icon('refresh', 16)} Renew a policy</button>`
  })}

  <section class="stats-grid stats-grid--compact" aria-label="Renewal summary">
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--warning">${icon('clock', 18)}</span><span class="stat-label">Due in 30 days</span></div><strong class="stat-value">${due30}</strong><span class="stat-note">Need immediate attention</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--info">${icon('calendar', 18)}</span><span class="stat-label">Due in 120 days</span></div><strong class="stat-value">${upcoming.length}</strong><span class="stat-note">In-force policies in window</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--success">${icon('check', 18)}</span><span class="stat-label">Renewals completed</span></div><strong class="stat-value">${completed.length}</strong><span class="stat-note">Recorded in this workspace</span></div>
  </section>

  <section class="card table-card">
    <div class="card-head"><div><h2>Upcoming expirations</h2><p class="card-subtitle">In-force policies with an end date in the next 120 days</p></div></div>
    ${upcoming.length ? `<div class="table-scroll"><table class="data-table">
      <thead><tr><th>Policy</th><th>Holder</th><th>Type</th><th>Expiry</th><th>Time left</th><th>Premium</th><th class="table-actions-col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${upcoming.map(({ policy, days }) => `<tr>
        <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
        <td data-label="Holder">${escapeHtml(policy.holder.name)}</td>
        <td data-label="Type">${escapeHtml(policy.type)}</td>
        <td data-label="Expiry">${escapeHtml(fmtDate(policy.dates.endDate))}</td>
        <td data-label="Time left"><span class="days-pill ${days <= 30 ? 'days-pill--urgent' : ''}">${days === 0 ? 'Today' : `${days} days`}</span></td>
        <td data-label="Premium"><span class="cell-primary">${escapeHtml(fmtMoney(policy.premium.amount))}</span>${badge(policy.premium.status, PREMIUM_TONE[policy.premium.status] || 'neutral')}</td>
        <td class="table-actions-col"><div class="row-actions">
          <button type="button" class="btn btn--ghost btn--xs" data-action="renew-one" data-id="${escapeHtml(policy.id)}">Renew</button>
          <button type="button" class="btn btn--ghost btn--xs" data-action="remind" data-id="${escapeHtml(policy.id)}" title="Simulate a reminder">Remind</button>
        </div></td>
      </tr>`).join('')}</tbody></table></div>` : emptyState({ title: 'No upcoming expirations', message: 'No in-force policies expire within the next 120 days.', iconName: 'calendar' })}
  </section>

  <section class="card table-card">
    <div class="card-head"><div><h2>Completed renewals</h2><p class="card-subtitle">Terms already extended</p></div></div>
    ${completed.length ? `<div class="table-scroll"><table class="data-table">
      <thead><tr><th>Policy</th><th>Renewed on</th><th>New term</th><th>New premium</th><th>Note</th></tr></thead>
      <tbody>${completed.map(({ policy, renewal }) => `<tr>
        <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
        <td data-label="Renewed on">${escapeHtml(fmtDate(renewal.renewedOn))}</td>
        <td data-label="New term">${escapeHtml(fmtDate(renewal.startDate))} → ${escapeHtml(fmtDate(renewal.endDate))}</td>
        <td data-label="New premium">${escapeHtml(fmtMoney(renewal.premium))}</td>
        <td data-label="Note">${escapeHtml(renewal.note || '—')}</td>
      </tr>`).join('')}</tbody></table></div>` : emptyState({ title: 'No renewals recorded', message: 'Renewed policies will appear here with their new term and premium.', iconName: 'refresh' })}
  </section>

  <div class="notice notice--info">${icon('info', 18)}<div>Reminders are <strong>simulated</strong> — they are recorded in the policy activity history but no email or message is sent.</div></div>`;
}

export function mount(root) {
  bindActions(root, {
    renew: () => openRenewalModal().then((done) => { if (done) requestRefresh(); }),
    'renew-one': (trigger) => openRenewalModal(trigger.dataset.id).then((done) => { if (done) requestRefresh(); }),
    remind: (trigger) => { sendReminder(trigger.dataset.id); requestRefresh(); }
  });
}
