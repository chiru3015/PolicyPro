// Full policy record: cover, premium ledger, endorsements, renewals,
// cancellations and a chronological activity history.

import { getPolicy, deletePolicy } from '../store.js';
import {
  pageHeader, badge, icon, emptyState, toast, confirmDialog, bindActions, requestRefresh
} from '../ui.js';
import { STATUS_TONE, PREMIUM_TONE, ENDORSEMENT_TONE, TYPE_ICON } from '../constants.js';
import {
  openEndorsementModal, openPaymentModal, openRenewalModal,
  openCancellationModal, deleteEndorsement
} from '../actions.js';
import {
  escapeHtml, fmtMoney, fmtDate, fmtNumber, daysBetween, todayISO, sum
} from '../utils.js';

function summaryTile({ label, value, sub, iconName }) {
  return `<div class="summary-tile"><span class="summary-icon">${icon(iconName, 18)}</span>
    <div><span class="summary-label">${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(sub)}</small></div></div>`;
}

function detailRow(label, value) {
  return `<div class="detail-row"><dt>${escapeHtml(label)}</dt><dd>${value}</dd></div>`;
}

export function render(ctx = {}) {
  const policy = getPolicy(ctx.id);
  if (!policy) {
    return `${pageHeader({ title: 'Policy not found', subtitle: 'This record is no longer available.' })}
      ${emptyState({ title: 'Policy not found', message: 'It may have been deleted from the register.', actionLabel: 'Back to policies', actionHref: '#/policies', iconName: 'file' })}`;
  }

  const days = daysBetween(todayISO(), policy.dates.endDate);
  const paid = sum(policy.premium.paymentHistory || [], (p) => p.status === 'Paid' ? p.amount : 0);
  const addons = policy.coverage.addons || [];

  return `${pageHeader({
    eyebrow: 'Policy detail',
    title: policy.number,
    subtitle: `${policy.type} insurance · ${policy.holder.name}`,
    actions: `<a class="btn btn--secondary" href="#/policies">${icon('arrow-left', 16)} Back to register</a>
      <a class="btn btn--secondary" href="#/policies/${escapeHtml(policy.id)}/edit">${icon('edit', 16)} Edit</a>
      <button type="button" class="btn btn--primary" data-action="renew">${icon('refresh', 16)} Renew</button>`
  })}

  <section class="card policy-hero">
    <div class="policy-hero-id">
      <span class="hero-avatar" aria-hidden="true">${escapeHtml(policy.holder.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase())}</span>
      <div><h2>${escapeHtml(policy.holder.name)}</h2><p>${escapeHtml(policy.holder.email)}</p></div>
    </div>
    <div class="policy-hero-badges">
      ${badge(policy.status, STATUS_TONE[policy.status] || 'neutral')}
      ${badge(policy.premium.status, PREMIUM_TONE[policy.premium.status] || 'neutral')}
    </div>
  </section>

  <section class="summary-grid" aria-label="Policy at a glance">
    ${summaryTile({ label: 'Sum assured', value: fmtMoney(policy.coverage.sumAssured), sub: `Deductible ${fmtMoney(policy.coverage.deductible)}`, iconName: 'shield' })}
    ${summaryTile({ label: 'Premium', value: fmtMoney(policy.premium.amount), sub: policy.premium.frequency, iconName: 'wallet' })}
    ${summaryTile({ label: 'Expiry', value: fmtDate(policy.dates.endDate), sub: days >= 0 ? `${days} days remaining` : `${Math.abs(days)} days overdue`, iconName: 'calendar' })}
    ${summaryTile({ label: 'Paid to date', value: fmtMoney(paid), sub: `Next due ${fmtDate(policy.premium.dueDate)}`, iconName: 'check' })}
  </section>

  <div class="detail-grid">
    <section class="card detail-card">
      <div class="card-head"><div><h2>Policy information</h2><p class="card-subtitle">Core record details</p></div></div>
      <dl class="detail-list">
        ${detailRow('Policy number', `<span class="mono">${escapeHtml(policy.number)}</span>`)}
        ${detailRow('Insurance type', `<span class="type-cell">${icon(TYPE_ICON[policy.type] || 'file', 15)} ${escapeHtml(policy.type)}</span>`)}
        ${detailRow('Status', badge(policy.status, STATUS_TONE[policy.status] || 'neutral'))}
        ${detailRow('Issue date', escapeHtml(fmtDate(policy.dates.issueDate)))}
        ${detailRow('Start date', escapeHtml(fmtDate(policy.dates.startDate)))}
        ${detailRow('End date', escapeHtml(fmtDate(policy.dates.endDate)))}
        ${detailRow('Term', `${fmtNumber(policy.terms.termMonths)} months`)}
        ${detailRow('Added to register', escapeHtml(fmtDate(policy.createdAt)))}
      </dl>
      <p class="detail-note">${escapeHtml(policy.terms.notes || 'No additional terms recorded.')}</p>
    </section>

    <section class="card detail-card">
      <div class="card-head"><div><h2>Policyholder</h2><p class="card-subtitle">Insured party contact details</p></div></div>
      <dl class="detail-list">
        ${detailRow('Full name', escapeHtml(policy.holder.name))}
        ${detailRow('Email', `<a href="mailto:${escapeHtml(policy.holder.email)}">${escapeHtml(policy.holder.email)}</a>`)}
        ${detailRow('Phone', escapeHtml(policy.holder.phone || '—'))}
        ${detailRow('Address', escapeHtml(policy.holder.address || '—'))}
      </dl>
      <div class="card-head card-head--sub"><div><h3>Cover details</h3></div></div>
      <p class="cover-description">${escapeHtml(policy.coverage.description || 'No cover description recorded.')}</p>
      <div class="chip-list">${addons.length ? addons.map((addon) => `<span class="chip">${icon('check', 13)} ${escapeHtml(addon)}</span>`).join('') : '<span class="muted">No add-ons recorded</span>'}</div>
    </section>

    <section class="card detail-card detail-card--wide">
      <div class="card-head">
        <div><h2>Premium & payments</h2><p class="card-subtitle">All transactions are simulated demonstration entries</p></div>
        <button type="button" class="btn btn--secondary btn--sm" data-action="record-payment">${icon('plus', 14)} Record payment</button>
      </div>
      <div class="mini-stats">
        <div><span>Premium amount</span><strong>${escapeHtml(fmtMoney(policy.premium.amount))}</strong></div>
        <div><span>Billing frequency</span><strong>${escapeHtml(policy.premium.frequency)}</strong></div>
        <div><span>Payment status</span>${badge(policy.premium.status, PREMIUM_TONE[policy.premium.status] || 'neutral')}</div>
        <div><span>Next due</span><strong>${escapeHtml(fmtDate(policy.premium.dueDate))}</strong></div>
      </div>
      ${(policy.premium.paymentHistory || []).length ? `<div class="table-scroll"><table class="data-table">
        <thead><tr><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th>Note</th></tr></thead>
        <tbody>${policy.premium.paymentHistory.map((payment) => `<tr>
          <td data-label="Date">${escapeHtml(fmtDate(payment.date))}</td>
          <td data-label="Method">${escapeHtml(payment.method)}</td>
          <td data-label="Amount">${escapeHtml(fmtMoney(payment.amount, true))}</td>
          <td data-label="Status">${badge(payment.status, PREMIUM_TONE[payment.status] || 'neutral')}</td>
          <td data-label="Note">${escapeHtml(payment.note || '—')}</td>
        </tr>`).join('')}</tbody></table></div>` : emptyState({ title: 'No payments recorded', message: 'Record a simulated payment to see it in the ledger.', iconName: 'wallet' })}
    </section>

    <section class="card detail-card">
      <div class="card-head">
        <div><h2>Endorsements</h2><p class="card-subtitle">Changes made after issue</p></div>
        <button type="button" class="btn btn--secondary btn--sm" data-action="add-endorsement">${icon('plus', 14)} Add</button>
      </div>
      ${(policy.endorsements || []).length ? `<ul class="record-list">${policy.endorsements.map((endorsement) => `<li>
        <div class="record-top"><strong>${escapeHtml(endorsement.type)}</strong>${badge(endorsement.status, ENDORSEMENT_TONE[endorsement.status] || 'neutral')}</div>
        <p>${escapeHtml(endorsement.description)}</p>
        <div class="record-meta"><span>Effective ${escapeHtml(fmtDate(endorsement.effectiveDate))}</span><span>Impact ${escapeHtml(fmtMoney(endorsement.premiumImpact))}</span></div>
        <div class="record-actions"><button type="button" class="text-btn" data-action="edit-endorsement" data-id="${escapeHtml(endorsement.id)}">Edit</button><button type="button" class="text-btn text-btn--danger" data-action="delete-endorsement" data-id="${escapeHtml(endorsement.id)}">Remove</button></div>
      </li>`).join('')}</ul>` : emptyState({ title: 'No endorsements', message: 'Coverage changes and add-ons will appear here.', iconName: 'edit' })}
    </section>

    <section class="card detail-card">
      <div class="card-head">
        <div><h2>Renewals</h2><p class="card-subtitle">Previous and planned terms</p></div>
      </div>
      ${(policy.renewals || []).length ? `<ul class="record-list">${policy.renewals.map((renewal) => `<li>
        <div class="record-top"><strong>Renewed ${escapeHtml(fmtDate(renewal.renewedOn))}</strong><span class="tag-soft">${escapeHtml(fmtMoney(renewal.premium))}</span></div>
        <p>${escapeHtml(renewal.note || 'Policy renewed for a further term.')}</p>
        <div class="record-meta"><span>From ${escapeHtml(fmtDate(renewal.startDate))}</span><span>To ${escapeHtml(fmtDate(renewal.endDate))}</span></div>
      </li>`).join('')}</ul>` : emptyState({ title: 'No renewals yet', message: 'Renewals will be recorded here when the term is extended.', iconName: 'refresh' })}
    </section>

    ${(policy.cancellations || []).length ? `<section class="card detail-card detail-card--wide">
      <div class="card-head"><div><h2>Cancellation</h2><p class="card-subtitle">Recorded cancellation details</p></div></div>
      <div class="cancellation-note">${icon('alert', 18)}<div><strong>${escapeHtml(policy.cancellations[0].reason)}</strong> effective ${escapeHtml(fmtDate(policy.cancellations[0].effectiveDate))}<p>${escapeHtml(policy.cancellations[0].note || 'No additional notes recorded.')}</p></div></div>
    </section>` : ''}

    <section class="card detail-card detail-card--wide">
      <div class="card-head"><div><h2>Activity history</h2><p class="card-subtitle">Most recent changes first</p></div></div>
      <ol class="timeline">${(policy.activity || []).map((entry) => `<li>
        <span class="timeline-dot timeline-dot--${escapeHtml(entry.kind || 'info')}"></span>
        <div><p>${escapeHtml(entry.text)}</p><span class="muted">${escapeHtml(fmtDate(entry.date))}</span></div>
      </li>`).join('')}</ol>
    </section>
  </div>

  <section class="card danger-zone">
    <div><h2>Danger zone</h2><p>Cancelling changes the policy status. Deleting permanently removes the record and its history.</p></div>
    <div class="danger-actions">
      <button type="button" class="btn btn--secondary" data-action="cancel">${icon('x-circle', 16)} Cancel policy</button>
      <button type="button" class="btn btn--danger-outline" data-action="delete">${icon('trash', 16)} Delete policy</button>
    </div>
  </section>`;
}

export function mount(root, ctx = {}) {
  const policy = getPolicy(ctx.id);
  if (!policy) return;
  bindActions(root, {
    renew: () => openRenewalModal(policy.id).then((done) => { if (done) requestRefresh(); }),
    'record-payment': () => openPaymentModal(policy.id).then((done) => { if (done) requestRefresh(); }),
    cancel: () => openCancellationModal(policy.id).then((done) => { if (done) requestRefresh(); }),
    'add-endorsement': () => openEndorsementModal(policy.id).then((done) => { if (done) requestRefresh(); }),
    'edit-endorsement': (trigger) => openEndorsementModal(policy.id, trigger.dataset.id).then((done) => { if (done) requestRefresh(); }),
    'delete-endorsement': async (trigger) => {
      const confirmed = await confirmDialog({
        title: 'Remove endorsement?',
        message: 'The endorsement will be removed and any applied premium impact reversed.',
        confirmLabel: 'Remove endorsement', danger: true
      });
      if (!confirmed) return;
      deleteEndorsement(policy.id, trigger.dataset.id);
      toast('Endorsement removed', 'success');
      requestRefresh();
    },
    delete: async () => {
      const confirmed = await confirmDialog({
        title: 'Delete this policy?',
        message: `${policy.number} and its full history will be permanently deleted. This cannot be undone.`,
        confirmLabel: 'Delete policy', danger: true
      });
      if (!confirmed) return;
      deletePolicy(policy.id);
      toast(`${policy.number} was deleted`, 'success');
      location.hash = '#/policies';
    }
  });
}
