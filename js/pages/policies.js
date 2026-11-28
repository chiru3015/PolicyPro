// Policy register and the create/edit form. All validation happens here before
// data reaches the store, and every dynamic value is escaped on output.

import {
  listPolicies, getPolicy, createPolicy, mutatePolicy, deletePolicy
} from '../store.js';
import { pageHeader, badge, icon, emptyState, toast, confirmDialog, bindActions } from '../ui.js';
import {
  POLICY_TYPES, POLICY_STATUSES, PREMIUM_STATUSES, FREQUENCIES,
  STATUS_TONE, PREMIUM_TONE, TYPE_ICON
} from '../constants.js';
import {
  escapeHtml, fmtMoney, fmtDate, daysBetween, todayISO, addMonthsISO,
  addYearsISO, isValidEmail, isValidDate, debounce, sortBy
} from '../utils.js';

function options(values, selected) {
  return values.map((value) => `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
}

function statusOptions(selected) {
  return POLICY_STATUSES.map((value) => `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
}

export function renderList(ctx = {}) {
  const params = ctx.params || new URLSearchParams();
  const initial = {
    search: params.get('q') || '',
    type: params.get('type') || '',
    status: params.get('status') || '',
    sort: 'endDate'
  };
  const policies = listPolicies();

  return `${pageHeader({
    eyebrow: 'Policy management',
    title: 'Policies',
    subtitle: `${policies.length} ${policies.length === 1 ? 'record' : 'records'} in your register. Search, filter and open any policy to manage its lifecycle.`,
    actions: `<a class="btn btn--primary" href="#/policies/new">${icon('plus', 16)} New policy</a>`
  })}

  <section class="card filter-card" aria-label="Policy filters">
    <div class="filter-grid">
      <div class="field field--search">
        <label for="policy-search">Search</label>
        <div class="input-with-icon">${icon('search', 17)}<input id="policy-search" type="search" data-filter="search" value="${escapeHtml(initial.search)}" placeholder="Policy number or holder name" autocomplete="off" /></div>
      </div>
      <div class="field">
        <label for="policy-type">Type</label>
        <select id="policy-type" data-filter="type"><option value="">All types</option>${options(POLICY_TYPES, initial.type)}</select>
      </div>
      <div class="field">
        <label for="policy-status">Status</label>
        <select id="policy-status" data-filter="status"><option value="">All statuses</option>${statusOptions(initial.status)}</select>
      </div>
      <div class="field">
        <label for="policy-sort">Sort by</label>
        <select id="policy-sort" data-filter="sort">
          <option value="endDate">Expiry date</option>
          <option value="number">Policy number</option>
          <option value="holder">Holder name</option>
          <option value="premium">Premium amount</option>
          <option value="created">Recently created</option>
        </select>
      </div>
    </div>
    <div class="filter-foot">
      <span class="result-count" data-role="count"></span>
      <button type="button" class="btn btn--ghost btn--sm" data-action="clear-filters">${icon('refresh', 14)} Clear filters</button>
    </div>
  </section>

  <section class="card table-card" id="policy-results" aria-live="polite"></section>`;
}

function applyFilters(root) {
  const search = root.querySelector('[data-filter="search"]').value.trim().toLowerCase();
  const type = root.querySelector('[data-filter="type"]').value;
  const status = root.querySelector('[data-filter="status"]').value;
  const sort = root.querySelector('[data-filter="sort"]').value;
  let rows = listPolicies().filter((policy) => {
    const matchesSearch = !search ||
      policy.number.toLowerCase().includes(search) ||
      policy.holder.name.toLowerCase().includes(search);
    return matchesSearch && (!type || policy.type === type) && (!status || policy.status === status);
  });
  const sorters = {
    endDate: (p) => p.dates?.endDate || '',
    number: (p) => p.number,
    holder: (p) => p.holder.name.toLowerCase(),
    premium: (p) => p.premium?.amount || 0,
    created: (p) => p.createdAt || ''
  };
  rows = sortBy(rows, sorters[sort] || sorters.endDate, sort === 'number' || sort === 'holder' ? 'asc' : 'desc');
  return rows;
}

function resultsHTML(rows, hasAnyPolicies) {
  if (!rows.length) {
    return hasAnyPolicies
      ? emptyState({ title: 'No matching policies', message: 'Try a different search term or clear the filters.', iconName: 'search' })
      : emptyState({ title: 'Your register is empty', message: 'Create your first policy to start managing cover.', actionLabel: 'New policy', actionHref: '#/policies/new', iconName: 'file' });
  }
  return `<div class="table-scroll"><table class="data-table">
    <thead><tr>
      <th>Policy</th><th>Policyholder</th><th>Type</th><th>Status</th>
      <th>Cover</th><th>Premium</th><th>Expiry</th><th class="table-actions-col"><span class="sr-only">Actions</span></th>
    </tr></thead>
    <tbody>${rows.map((policy) => {
      const days = daysBetween(todayISO(), policy.dates?.endDate);
      return `<tr>
        <td data-label="Policy"><a class="link-strong" href="#/policy/${escapeHtml(policy.id)}">${escapeHtml(policy.number)}</a></td>
        <td data-label="Policyholder"><span class="cell-primary">${escapeHtml(policy.holder.name)}</span><span class="cell-secondary">${escapeHtml(policy.holder.email)}</span></td>
        <td data-label="Type"><span class="type-cell">${icon(TYPE_ICON[policy.type] || 'file', 15)} ${escapeHtml(policy.type)}</span></td>
        <td data-label="Status">${badge(policy.status, STATUS_TONE[policy.status] || 'neutral')}</td>
        <td data-label="Cover">${escapeHtml(fmtMoney(policy.coverage?.sumAssured))}</td>
        <td data-label="Premium"><span class="cell-primary">${escapeHtml(fmtMoney(policy.premium?.amount))}</span>${badge(policy.premium?.status, PREMIUM_TONE[policy.premium?.status] || 'neutral')}</td>
        <td data-label="Expiry"><span class="cell-primary">${escapeHtml(fmtDate(policy.dates?.endDate))}</span>${days >= 0 && days <= 30 ? `<span class="cell-secondary warning-text">In ${days} days</span>` : ''}</td>
        <td class="table-actions-col">
          <div class="row-actions">
            <a class="icon-btn" href="#/policy/${escapeHtml(policy.id)}" title="View policy" aria-label="View ${escapeHtml(policy.number)}">${icon('eye', 16)}</a>
            <a class="icon-btn" href="#/policies/${escapeHtml(policy.id)}/edit" title="Edit policy" aria-label="Edit ${escapeHtml(policy.number)}">${icon('edit', 16)}</a>
            <button type="button" class="icon-btn icon-btn--danger" data-action="delete-policy" data-id="${escapeHtml(policy.id)}" title="Delete policy" aria-label="Delete ${escapeHtml(policy.number)}">${icon('trash', 16)}</button>
          </div>
        </td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

export function mountList(root) {
  const results = root.querySelector('#policy-results');
  const count = root.querySelector('[data-role="count"]');

  function refresh() {
    const rows = applyFilters(root);
    results.innerHTML = resultsHTML(rows, listPolicies().length > 0);
    count.textContent = `Showing ${rows.length} of ${listPolicies().length} policies`;
  }

  root.querySelector('[data-filter="search"]').addEventListener('input', debounce(refresh, 140));
  ['type', 'status', 'sort'].forEach((key) => {
    root.querySelector(`[data-filter="${key}"]`).addEventListener('change', refresh);
  });
  root.querySelector('[data-action="clear-filters"]').addEventListener('click', () => {
    root.querySelector('[data-filter="search"]').value = '';
    root.querySelector('[data-filter="type"]').value = '';
    root.querySelector('[data-filter="status"]').value = '';
    root.querySelector('[data-filter="sort"]').value = 'endDate';
    refresh();
    toast('Filters cleared', 'info');
  });
  bindActions(root, {
    'delete-policy': async (trigger) => {
      const policy = getPolicy(trigger.dataset.id);
      if (!policy) return;
      const confirmed = await confirmDialog({
        title: 'Delete this policy?',
        message: `${policy.number} (${policy.holder.name}) will be permanently removed from the register. This cannot be undone.`,
        confirmLabel: 'Delete policy',
        danger: true
      });
      if (!confirmed) return;
      deletePolicy(policy.id);
      toast(`${policy.number} was deleted`, 'success');
      refresh();
    }
  });
  refresh();
}

/* ----------------------------- create / edit form ----------------------------- */

function field(label, name, inputHTML, hint = '', required = false) {
  return `<div class="field">
    <label for="${name}">${escapeHtml(label)}${required ? ' <span class="required" aria-hidden="true">*</span>' : ''}</label>
    ${inputHTML}
    ${hint ? `<small class="field-hint">${escapeHtml(hint)}</small>` : ''}
    <small class="field-error" data-error-for="${name}" hidden></small>
  </div>`;
}

export function renderForm(ctx = {}) {
  const policy = ctx.id ? getPolicy(ctx.id) : null;
  if (ctx.id && !policy) {
    return `${pageHeader({ title: 'Policy not found', subtitle: 'The record you requested is no longer in the register.' })}
      ${emptyState({ title: 'Policy not found', message: 'It may have been deleted. Return to the register to continue.', actionLabel: 'Back to policies', actionHref: '#/policies', iconName: 'file' })}`;
  }
  const isEdit = Boolean(policy);
  const holder = policy?.holder || {};
  const coverage = policy?.coverage || {};
  const premium = policy?.premium || {};
  const dates = policy?.dates || {};

  const form = (name, type, value, extra = '') =>
    `<input id="${name}" name="${name}" type="${type}" value="${escapeHtml(value ?? '')}" ${extra} />`;

  return `${pageHeader({
    eyebrow: isEdit ? `Policy ${policy.number}` : 'Policy creation',
    title: isEdit ? 'Edit policy' : 'Create a new policy',
    subtitle: isEdit ? 'Update the policy details below. Changes are recorded in the activity history.' : 'Complete the sections below to add a policy to the register.',
    actions: `<a class="btn btn--secondary" href="${isEdit ? `#/policy/${escapeHtml(policy.id)}` : '#/policies'}">${icon('arrow-left', 16)} Back</a>`
  })}

  ${!isEdit ? `<div class="notice notice--info">${icon('info', 18)}<div>This form creates a <strong>demonstration record</strong>. All data is stored locally in your browser.</div></div>` : ''}

  <form data-form="policy" class="policy-form" novalidate>
    <div class="form-alert" data-role="alert" hidden></div>
    <div class="form-layout">
      <div class="form-main">
        <section class="card form-section">
          <div class="section-head"><span class="section-number">1</span><div><h2>Policy details</h2><p>Choose the product line and current status.</p></div></div>
          <div class="field-grid">
            ${field('Insurance type', 'type', `<select id="type" name="type">${options(POLICY_TYPES, policy?.type || 'Life')}</select>`, '', true)}
            ${field('Policy status', 'status', `<select id="status" name="status">${statusOptions(policy?.status || 'Draft')}</select>`, '', true)}
          </div>
        </section>

        <section class="card form-section">
          <div class="section-head"><span class="section-number">2</span><div><h2>Policyholder</h2><p>Contact details for the insured party.</p></div></div>
          <div class="field-grid">
            ${field('Full name', 'holderName', form('holderName', 'text', holder.name, 'placeholder="e.g. Ananya Sharma" autocomplete="name"'), '', true)}
            ${field('Email address', 'holderEmail', form('holderEmail', 'email', holder.email, 'placeholder="name@example.com" autocomplete="email"'), '', true)}
            ${field('Phone number', 'holderPhone', form('holderPhone', 'tel', holder.phone, 'placeholder="+1 415 555 0100" autocomplete="tel"'))}
            ${field('Address', 'holderAddress', form('holderAddress', 'text', holder.address, 'placeholder="Street, city, state" autocomplete="street-address"'))}
          </div>
        </section>

        <section class="card form-section">
          <div class="section-head"><span class="section-number">3</span><div><h2>Cover & premium</h2><p>Financial terms of the policy.</p></div></div>
          <div class="field-grid">
            ${field('Sum assured (USD)', 'sumAssured', form('sumAssured', 'number', coverage.sumAssured ?? '', 'min="1" step="1" inputmode="numeric"'), '', true)}
            ${field('Deductible (USD)', 'deductible', form('deductible', 'number', coverage.deductible ?? 0, 'min="0" step="1" inputmode="numeric"'))}
            ${field('Premium amount (USD)', 'amount', form('amount', 'number', premium.amount ?? '', 'min="1" step="0.01" inputmode="decimal"'), '', true)}
            ${field('Billing frequency', 'frequency', `<select id="frequency" name="frequency">${FREQUENCIES.map((f) => `<option value="${f}" ${f === (premium.frequency || 'Annual') ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}
            ${field('Premium status', 'premiumStatus', `<select id="premiumStatus" name="premiumStatus">${PREMIUM_STATUSES.map((s) => `<option value="${s}" ${s === (premium.status || 'Not Due') ? 'selected' : ''}>${s}</option>`).join('')}</select>`)}
            ${field('Premium due date', 'dueDate', form('dueDate', 'date', premium.dueDate || '', 'min="1900-01-01"'))}
            ${field('Add-ons', 'addons', form('addons', 'text', (coverage.addons || []).join(', '), 'placeholder="Separate multiple add-ons with commas"'), 'Comma-separated list of optional covers.')}
            <div class="field field--full">
              ${field('Cover description', 'description', `<textarea id="description" name="description" rows="3" placeholder="Describe the cover provided">${escapeHtml(coverage.description || '')}</textarea>`)}
            </div>
          </div>
        </section>

        <section class="card form-section">
          <div class="section-head"><span class="section-number">4</span><div><h2>Dates & terms</h2><p>The policy term and any notes.</p></div></div>
          <div class="field-grid">
            ${field('Issue date', 'issueDate', form('issueDate', 'date', dates.issueDate || todayISO(), 'required'), '', true)}
            ${field('Start date', 'startDate', form('startDate', 'date', dates.startDate || todayISO(), 'required'), '', true)}
            ${field('End date', 'endDate', form('endDate', 'date', dates.endDate || addYearsISO(todayISO(), 1), 'required'), '', true)}
            ${field('Term (months)', 'termMonths', form('termMonths', 'number', policy?.terms?.termMonths ?? 12, 'min="1" max="600" step="1" inputmode="numeric"'))}
            <div class="field field--full">
              ${field('Terms & notes', 'notes', `<textarea id="notes" name="notes" rows="3" placeholder="Any additional terms or notes">${escapeHtml(policy?.terms?.notes || '')}</textarea>`)}
            </div>
          </div>
        </section>
      </div>

      <aside class="form-side">
        <div class="card sticky-card">
          <div class="card-head"><div><h2>Ready to save?</h2><p class="card-subtitle">Check the essentials before continuing.</p></div></div>
          <ul class="checklist">
            <li>${icon('check', 15)} A policy type and status are selected</li>
            <li>${icon('check', 15)} Holder name and email are valid</li>
            <li>${icon('check', 15)} Cover and premium amounts are positive</li>
            <li>${icon('check', 15)} End date is after the start date</li>
          </ul>
          <div class="form-side-actions">
            <button type="submit" class="btn btn--primary btn--block" data-role="submit">${icon('save', 16)} ${isEdit ? 'Save changes' : 'Create policy'}</button>
            <a class="btn btn--ghost btn--block" href="${isEdit ? `#/policy/${escapeHtml(policy.id)}` : '#/policies'}">Cancel</a>
          </div>
          <p class="form-side-note">${isEdit ? 'Changes are added to the policy activity history.' : 'A policy number is assigned automatically.'}</p>
        </div>
      </aside>
    </div>
  </form>`;
}

function validate(data) {
  const errors = {};
  if (!data.type) errors.type = 'Select an insurance type.';
  if (!data.status) errors.status = 'Select a policy status.';
  if (data.holderName.trim().length < 2) errors.holderName = 'Enter the policyholder’s full name.';
  if (!isValidEmail(data.holderEmail)) errors.holderEmail = 'Enter a valid email address.';
  const sum = Number(data.sumAssured);
  if (!Number.isFinite(sum) || sum <= 0) errors.sumAssured = 'Enter a sum assured greater than zero.';
  const deductible = Number(data.deductible || 0);
  if (!Number.isFinite(deductible) || deductible < 0) errors.deductible = 'Deductible cannot be negative.';
  const amount = Number(data.amount);
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Enter a premium greater than zero.';
  ['issueDate', 'startDate', 'endDate'].forEach((key) => {
    if (!isValidDate(data[key])) errors[key] = 'Enter a valid date.';
  });
  if (isValidDate(data.startDate) && isValidDate(data.endDate) && data.endDate <= data.startDate) {
    errors.endDate = 'End date must be after the start date.';
  }
  if (isValidDate(data.issueDate) && isValidDate(data.startDate) && data.issueDate > data.startDate) {
    errors.issueDate = 'Issue date cannot be after the start date.';
  }
  if (data.dueDate && !isValidDate(data.dueDate)) errors.dueDate = 'Enter a valid due date.';
  const term = Number(data.termMonths);
  if (!Number.isFinite(term) || term < 1 || term > 600) errors.termMonths = 'Term must be between 1 and 600 months.';
  return errors;
}

export function mountForm(root, ctx = {}) {
  const form = root.querySelector('form[data-form="policy"]');
  if (!form) return;
  const alertBox = form.querySelector('[data-role="alert"]');
  const submit = form.querySelector('[data-role="submit"]');

  form.addEventListener('input', (event) => {
    const key = event.target.name;
    const error = form.querySelector(`[data-error-for="${CSS.escape(key)}"]`);
    if (error) { error.hidden = true; event.target.classList.remove('is-invalid'); }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const errors = validate(data);
    form.querySelectorAll('.field-error').forEach((el) => { el.hidden = true; });
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));

    const keys = Object.keys(errors);
    if (keys.length) {
      alertBox.textContent = 'Please correct the highlighted fields before saving.';
      alertBox.hidden = false;
      keys.forEach((key) => {
        const error = form.querySelector(`[data-error-for="${CSS.escape(key)}"]`);
        const input = form.elements[key];
        if (error) { error.textContent = errors[key]; error.hidden = false; }
        if (input) input.classList.add('is-invalid');
      });
      form.querySelector(`[name="${CSS.escape(keys[0])}"]`)?.focus();
      return;
    }
    alertBox.hidden = true;
    submit.disabled = true;
    submit.textContent = 'Saving…';

    const details = {
      type: data.type,
      status: data.status,
      holder: {
        name: data.holderName.trim(), email: data.holderEmail.trim(),
        phone: data.holderPhone.trim(), address: data.holderAddress.trim()
      },
      coverage: {
        sumAssured: Number(data.sumAssured), deductible: Number(data.deductible || 0),
        description: data.description.trim(),
        addons: data.addons.split(',').map((item) => item.trim()).filter(Boolean)
      },
      premium: {
        amount: Number(data.amount), frequency: data.frequency,
        status: data.premiumStatus, dueDate: data.dueDate || addMonthsISO(todayISO(), 1)
      },
      dates: { issueDate: data.issueDate, startDate: data.startDate, endDate: data.endDate },
      terms: { termMonths: Number(data.termMonths), notes: data.notes.trim() }
    };

    setTimeout(() => {
      if (ctx.id) {
        const updated = mutatePolicy(ctx.id, (policy) => {
          Object.assign(policy, {
            type: details.type, status: details.status, holder: details.holder,
            coverage: { ...policy.coverage, ...details.coverage },
            premium: { ...policy.premium, ...details.premium },
            dates: details.dates, terms: details.terms
          });
          policy.activity.unshift({ id: `act_${Date.now()}`, date: todayISO(), text: 'Policy details updated', kind: 'status' });
          return policy;
        });
        if (!updated) {
          alertBox.textContent = 'This policy no longer exists. Returning to the register.';
          alertBox.hidden = false;
          submit.disabled = false;
          return;
        }
        toast(`${updated.number} was updated`, 'success');
        location.hash = `#/policy/${updated.id}`;
      } else {
        const created = createPolicy(details);
        toast(`${created.number} was created`, 'success');
        location.hash = `#/policy/${created.id}`;
      }
    }, 260);
  });
}
