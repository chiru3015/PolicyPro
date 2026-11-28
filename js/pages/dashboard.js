// Dashboard figures are computed from stored policy and payment records on
// every render — there are no unrelated hardcoded numbers on this screen.

import { listPolicies } from '../store.js';
import { pageHeader, badge, icon, emptyState } from '../ui.js';
import { donutChart, barChart, columnChart, CHART_COLORS } from '../charts.js';
import { POLICY_TYPES, IN_FORCE_STATUSES, PREMIUM_TONE } from '../constants.js';
import {
  escapeHtml, fmtMoney, fmtNumber, fmtDate, relativeDate, daysBetween,
  todayISO, sum, sortBy, groupCount
} from '../utils.js';

function statCard({ label, value, note, iconName, tone = 'primary', href = '' }) {
  const inner = `<div class="stat-top"><span class="stat-icon stat-icon--${tone}">${icon(iconName, 19)}</span><span class="stat-label">${escapeHtml(label)}</span></div>
    <strong class="stat-value">${escapeHtml(value)}</strong>
    <span class="stat-note">${escapeHtml(note)}</span>`;
  return href
    ? `<a class="stat-card" href="${escapeHtml(href)}">${inner}</a>`
    : `<div class="stat-card">${inner}</div>`;
}

function monthlyCollections(policies) {
  const months = [];
  const cursor = new Date();
  cursor.setDate(1);
  for (let index = 5; index >= 0; index -= 1) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth() - index, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d),
      value: 0
    });
  }
  policies.forEach((policy) => {
    (policy.premium?.paymentHistory || []).forEach((payment) => {
      if (payment.status !== 'Paid') return;
      const key = String(payment.date || '').slice(0, 7);
      const bucket = months.find((month) => month.key === key);
      if (bucket) bucket.value += Number(payment.amount) || 0;
    });
  });
  return months.map(({ label, value }) => ({ label, value }));
}

export function render() {
  const policies = listPolicies();
  const today = todayISO();
  const inForce = policies.filter((p) => IN_FORCE_STATUSES.includes(p.status));
  const expiring = inForce.filter((p) => {
    const days = daysBetween(today, p.dates?.endDate);
    return days >= 0 && days <= 30;
  });
  const collected = sum(policies, (p) =>
    sum(p.premium?.paymentHistory || [], (payment) => payment.status === 'Paid' ? payment.amount : 0)
  );
  const outstanding = sum(policies, (p) =>
    ['Pending', 'Overdue'].includes(p.premium?.status) ? p.premium?.amount : 0
  );

  const typeCounts = groupCount(policies, (p) => p.type);
  const distribution = POLICY_TYPES.map((type, index) => ({
    label: type, value: typeCounts[type] || 0, color: CHART_COLORS[index % CHART_COLORS.length]
  })).filter((item) => item.value > 0);

  const premiumByType = POLICY_TYPES.map((type) => ({
    label: type,
    value: sum(policies.filter((p) => p.type === type), (p) => p.premium?.amount)
  })).filter((item) => item.value > 0);

  const renewals = sortBy(
    inForce.filter((p) => {
      const days = daysBetween(today, p.dates?.endDate);
      return days >= 0 && days <= 60;
    }),
    (p) => p.dates?.endDate
  ).slice(0, 5);

  const activity = policies.flatMap((policy) =>
    (policy.activity || []).filter((entry) => entry.date <= today).map((entry) => ({ ...entry, policy }))
  );
  const recentActivity = sortBy(activity, (entry) => entry.date || '', 'desc').slice(0, 6);

  return `${pageHeader({
    eyebrow: 'Overview',
    title: 'Good to see you, Avery',
    subtitle: 'Here is the current state of your policy portfolio.',
    actions: `<a class="btn btn--primary" href="#/policies/new">${icon('plus', 16)} New policy</a>
      <a class="btn btn--secondary" href="#/reports">${icon('chart', 16)} View reports</a>`
  })}

  <section class="stats-grid" aria-label="Portfolio summary">
    ${statCard({ label: 'Total policies', value: fmtNumber(policies.length), note: 'Across all six product lines', iconName: 'file', tone: 'primary', href: '#/policies' })}
    ${statCard({ label: 'In force', value: fmtNumber(inForce.length), note: 'Active and renewed policies', iconName: 'shield', tone: 'success', href: '#/policies?status=Active' })}
    ${statCard({ label: 'Expiring in 30 days', value: fmtNumber(expiring.length), note: 'Policies needing attention', iconName: 'clock', tone: 'warning', href: '#/renewals' })}
    ${statCard({ label: 'Premium collected', value: fmtMoney(collected), note: `Outstanding ${fmtMoney(outstanding)}`, iconName: 'wallet', tone: 'info', href: '#/premiums' })}
  </section>

  <div class="dashboard-grid">
    <section class="card chart-card">
      <div class="card-head">
        <div><h2>Policy distribution</h2><p class="card-subtitle">Portfolio mix by insurance type</p></div>
        <span class="card-kicker">${fmtNumber(policies.length)} total</span>
      </div>
      ${policies.length ? donutChart(distribution, { centerValue: fmtNumber(policies.length), centerLabel: 'policies' })
        : emptyState({ title: 'No policies yet', message: 'Create a policy to see the portfolio mix.', iconName: 'chart' })}
    </section>

    <section class="card chart-card">
      <div class="card-head">
        <div><h2>Premium by product line</h2><p class="card-subtitle">Annualised premium value</p></div>
        <span class="card-kicker">${fmtMoney(sum(policies, (p) => p.premium?.amount))}</span>
      </div>
      ${barChart(premiumByType, { formatter: (value) => fmtMoney(value) })}
    </section>

    <section class="card chart-card chart-card--wide">
      <div class="card-head">
        <div><h2>Premium collections</h2><p class="card-subtitle">Paid premiums over the last six months</p></div>
        <span class="card-kicker">${fmtMoney(collected)} collected</span>
      </div>
      ${columnChart(monthlyCollections(policies))}
    </section>

    <section class="card">
      <div class="card-head">
        <div><h2>Upcoming renewals</h2><p class="card-subtitle">In-force policies expiring within 60 days</p></div>
        <a class="text-link" href="#/renewals">All renewals ${icon('arrow-right', 15)}</a>
      </div>
      ${renewals.length ? `<div class="table-scroll"><table class="data-table">
        <thead><tr><th>Policy</th><th>Holder</th><th>Expiry</th><th>Status</th><th class="table-actions-col"></th></tr></thead>
        <tbody>${renewals.map((policy) => {
          const days = daysBetween(today, policy.dates.endDate);
          return `<tr>
            <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
            <td data-label="Holder">${escapeHtml(policy.holder.name)}</td>
            <td data-label="Expiry">${escapeHtml(fmtDate(policy.dates.endDate))} <span class="muted">(${days}d)</span></td>
            <td data-label="Premium">${badge(policy.premium.status, PREMIUM_TONE[policy.premium.status] || 'neutral')}</td>
            <td class="table-actions-col"><a class="btn btn--ghost btn--xs" href="#/renewals">Renew</a></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : emptyState({ title: 'Nothing due soon', message: 'No in-force policies expire in the next 60 days.', iconName: 'calendar' })}
    </section>

    <section class="card">
      <div class="card-head">
        <div><h2>Recent activity</h2><p class="card-subtitle">Latest changes across your policies</p></div>
      </div>
      ${recentActivity.length ? `<ul class="activity-list">${recentActivity.map((entry) => `
        <li class="activity-item">
          <span class="activity-dot activity-dot--${escapeHtml(entry.kind || 'info')}">${icon(entry.kind === 'payment' ? 'wallet' : entry.kind === 'renewal' ? 'refresh' : entry.kind === 'endorsement' ? 'edit' : entry.kind === 'status' ? 'x-circle' : 'file', 14)}</span>
          <div><p>${escapeHtml(entry.text)}</p><span class="muted">${escapeHtml(entry.policy.number)} · ${escapeHtml(relativeDate(entry.date))}</span></div>
        </li>`).join('')}</ul>` : emptyState({ title: 'No activity yet', message: 'Changes to policies will appear here.', iconName: 'activity' })}
    </section>
  </div>`;
}
