// Portfolio-wide endorsement register with filters and full lifecycle actions.

import { listPolicies } from '../store.js';
import { pageHeader, badge, icon, emptyState, toast, confirmDialog, bindActions, requestRefresh } from '../ui.js';
import { ENDORSEMENT_TONE } from '../constants.js';
import { openEndorsementModal, deleteEndorsement } from '../actions.js';
import { escapeHtml, fmtMoney, fmtDate, debounce, sum, sortBy } from '../utils.js';

function allEndorsements() {
  return listPolicies().flatMap((policy) =>
    (policy.endorsements || []).map((endorsement) => ({ policy, endorsement }))
  );
}

export function render() {
  const records = allEndorsements();
  const approved = records.filter((item) => item.endorsement.status === 'Approved').length;
  const pending = records.filter((item) => item.endorsement.status === 'Pending').length;
  const impact = sum(records, (item) => item.endorsement.applied ? item.endorsement.premiumImpact : 0);

  return `${pageHeader({
    eyebrow: 'Policy changes',
    title: 'Endorsements',
    subtitle: 'Track cover changes, add-ons and corrections against their policies.',
    actions: `<button type="button" class="btn btn--primary" data-action="add">${icon('plus', 16)} Add endorsement</button>`
  })}

  <section class="stats-grid stats-grid--compact" aria-label="Endorsement summary">
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--primary">${icon('edit', 18)}</span><span class="stat-label">Total endorsements</span></div><strong class="stat-value">${records.length}</strong><span class="stat-note">Across all policies</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--success">${icon('check', 18)}</span><span class="stat-label">Approved</span></div><strong class="stat-value">${approved}</strong><span class="stat-note">Applied to cover or premium</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--warning">${icon('clock', 18)}</span><span class="stat-label">Awaiting review</span></div><strong class="stat-value">${pending}</strong><span class="stat-note">Pending approval</span></div>
    <div class="stat-card"><div class="stat-top"><span class="stat-icon stat-icon--info">${icon('wallet', 18)}</span><span class="stat-label">Applied premium impact</span></div><strong class="stat-value">${escapeHtml(fmtMoney(impact))}</strong><span class="stat-note">Net adjustment to premiums</span></div>
  </section>

  <section class="card filter-card" aria-label="Endorsement filters">
    <div class="filter-grid filter-grid--three">
      <div class="field field--search"><label for="end-search">Search</label>
        <div class="input-with-icon">${icon('search', 17)}<input id="end-search" type="search" data-filter="search" placeholder="Policy, holder or description" autocomplete="off" /></div>
      </div>
      <div class="field"><label for="end-status">Status</label>
        <select id="end-status" data-filter="status"><option value="">All statuses</option>${['Approved', 'Pending', 'Rejected'].map((s) => `<option value="${s}">${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label for="end-type">Type</label>
        <select id="end-type" data-filter="type"><option value="">All types</option>${['Coverage Change', 'Add-on', 'Correction', 'Other'].map((s) => `<option value="${s}">${s}</option>`).join('')}</select>
      </div>
    </div>
    <div class="filter-foot"><span class="result-count" data-role="count"></span><button type="button" class="btn btn--ghost btn--sm" data-action="clear">${icon('refresh', 14)} Clear filters</button></div>
  </section>

  <section class="card table-card" id="end-results" aria-live="polite"></section>`;
}

function rowsHTML(rows) {
  if (!rows.length) {
    return emptyState({ title: 'No endorsements found', message: 'Adjust your filters or record a new endorsement.', iconName: 'edit' });
  }
  return `<div class="table-scroll"><table class="data-table">
    <thead><tr><th>Policy</th><th>Type</th><th>Description</th><th>Effective</th><th>Status</th><th>Impact</th><th class="table-actions-col"><span class="sr-only">Actions</span></th></tr></thead>
    <tbody>${rows.map(({ policy, endorsement }) => `<tr>
      <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a><span class="cell-secondary">${escapeHtml(policy.holder.name)}</span></td>
      <td data-label="Type">${escapeHtml(endorsement.type)}</td>
      <td data-label="Description">${escapeHtml(endorsement.description)}</td>
      <td data-label="Effective">${escapeHtml(fmtDate(endorsement.effectiveDate))}</td>
      <td data-label="Status">${badge(endorsement.status, ENDORSEMENT_TONE[endorsement.status] || 'neutral')}</td>
      <td data-label="Impact">${escapeHtml(fmtMoney(endorsement.premiumImpact))}</td>
      <td class="table-actions-col"><div class="row-actions">
        <button type="button" class="icon-btn" data-action="edit" data-policy="${escapeHtml(policy.id)}" data-id="${escapeHtml(endorsement.id)}" aria-label="Edit endorsement" title="Edit">${icon('edit', 16)}</button>
        <button type="button" class="icon-btn icon-btn--danger" data-action="delete" data-policy="${escapeHtml(policy.id)}" data-id="${escapeHtml(endorsement.id)}" aria-label="Delete endorsement" title="Delete">${icon('trash', 16)}</button>
      </div></td>
    </tr>`).join('')}</tbody></table></div>`;
}

export function mount(root) {
  const results = root.querySelector('#end-results');
  const count = root.querySelector('[data-role="count"]');
  const search = root.querySelector('[data-filter="search"]');
  const status = root.querySelector('[data-filter="status"]');
  const type = root.querySelector('[data-filter="type"]');

  function refresh() {
    const term = search.value.trim().toLowerCase();
    const rows = sortBy(allEndorsements().filter(({ policy, endorsement }) => {
      const matchesTerm = !term || `${policy.number} ${policy.holder.name} ${endorsement.description}`.toLowerCase().includes(term);
      return matchesTerm && (!status.value || endorsement.status === status.value) && (!type.value || endorsement.type === type.value);
    }), (item) => item.endorsement.effectiveDate, 'desc');
    results.innerHTML = rowsHTML(rows);
    count.textContent = `Showing ${rows.length} of ${allEndorsements().length} endorsements`;
  }

  search.addEventListener('input', debounce(refresh, 140));
  status.addEventListener('change', refresh);
  type.addEventListener('change', refresh);
  root.querySelector('[data-action="clear"]').addEventListener('click', () => {
    search.value = ''; status.value = ''; type.value = '';
    refresh(); toast('Filters cleared', 'info');
  });

  bindActions(root, {
    add: () => openEndorsementModal().then((done) => { if (done) requestRefresh(); }),
    edit: (trigger) => openEndorsementModal(trigger.dataset.policy, trigger.dataset.id).then((done) => { if (done) requestRefresh(); }),
    delete: async (trigger) => {
      const confirmed = await confirmDialog({
        title: 'Remove endorsement?',
        message: 'The endorsement will be removed and any applied premium impact reversed.',
        confirmLabel: 'Remove endorsement', danger: true
      });
      if (!confirmed) return;
      deleteEndorsement(trigger.dataset.policy, trigger.dataset.id);
      toast('Endorsement removed', 'success');
      requestRefresh();
    }
  });
  refresh();
}
