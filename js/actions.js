// Lifecycle actions shared by the detail, endorsements, renewals, cancellations
// and premiums screens. Keeping them in one module guarantees that a change
// made from any screen updates the same policy record in the same way.

import { getPolicy, listPolicies, mutatePolicy } from './store.js';
import { openModal, toast } from './ui.js';
import {
  CANCELLATION_REASONS, ENDORSEMENT_TYPES, ENDORSEMENT_STATUSES,
  PAYMENT_METHODS, PREMIUM_STATUSES
} from './constants.js';
import {
  escapeHtml, uid, todayISO, addYearsISO, isValidDate, fmtMoney, fmtDate
} from './utils.js';

function textField(label, name, value = '', type = 'text', extra = '') {
  return `<div class="field"><label for="modal-${name}">${escapeHtml(label)}</label>
    <input id="modal-${name}" name="${name}" type="${type}" value="${escapeHtml(value ?? '')}" ${extra} />
    <small class="field-error" data-error-for="${name}" hidden></small></div>`;
}

function selectField(label, name, values, selected = '') {
  return `<div class="field"><label for="modal-${name}">${escapeHtml(label)}</label>
    <select id="modal-${name}" name="${name}">${values.map((value) =>
      `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`
    ).join('')}</select></div>`;
}

function areaField(label, name, value = '', rows = 3) {
  return `<div class="field field--full"><label for="modal-${name}">${escapeHtml(label)}</label>
    <textarea id="modal-${name}" name="${name}" rows="${rows}">${escapeHtml(value || '')}</textarea></div>`;
}

function showErrors(form, errors) {
  form.querySelectorAll('.field-error').forEach((el) => { el.hidden = true; });
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  const keys = Object.keys(errors);
  keys.forEach((key) => {
    const target = form.querySelector(`[data-error-for="${CSS.escape(key)}"]`);
    const input = form.elements[key];
    if (target) { target.textContent = errors[key]; target.hidden = false; }
    if (input) input.classList.add('is-invalid');
  });
  if (keys.length) {
    const alert = form.querySelector('[data-role="alert"]');
    if (alert) { alert.textContent = 'Please correct the highlighted fields.'; alert.hidden = false; }
    form.elements[keys[0]]?.focus();
  }
  return keys.length === 0;
}

function modalShell({ title, subtitle, fields, confirmLabel, danger = false }) {
  return `<form data-modal-form class="modal-form" novalidate>
    <div class="form-alert" data-role="alert" hidden></div>
    <div class="field-grid">${fields}</div>
    <footer class="modal-foot">
      <button type="button" class="btn btn--secondary" data-modal-value="cancel">Cancel</button>
      <button type="submit" class="btn btn--${danger ? 'danger' : 'primary'}" data-role="save">${escapeHtml(confirmLabel)}</button>
    </footer>
  </form>`;
}

/* ------------------------------- endorsement -------------------------------- */

export function openEndorsementModal(policyId = null, endorsementId = null) {
  const policies = listPolicies();
  if (!policies.length) {
    toast('Create a policy before adding an endorsement', 'info');
    return Promise.resolve(false);
  }
  let policy = policyId ? getPolicy(policyId) : policies[0];
  if (!policy) return Promise.resolve(false);
  const existing = endorsementId ? (policy.endorsements || []).find((item) => item.id === endorsementId) : null;
  if (endorsementId && !existing) {
    const owner = policies.find((p) => (p.endorsements || []).some((item) => item.id === endorsementId));
    if (!owner) return Promise.resolve(false);
    policy = owner;
  }
  const record = existing || {};

  return openModal({
    title: existing ? 'Edit endorsement' : 'Add endorsement',
    subtitle: existing ? `Recorded against ${policy.number}` : 'Record a change to cover, an add-on or a correction.',
    size: 'lg',
    body: modalShell({
      title: 'Endorsement',
      confirmLabel: existing ? 'Save endorsement' : 'Add endorsement',
      fields: `${selectField('Policy', 'policyId', policies.map((p) => p.id), policy.id)}${selectField('Type', 'type', ENDORSEMENT_TYPES, record.type || 'Coverage Change')}
        ${textField('Effective date', 'effectiveDate', record.effectiveDate || todayISO(), 'date', 'required')}
        ${textField('Premium impact (USD)', 'premiumImpact', record.premiumImpact ?? 0, 'number', 'step="0.01"')}
        ${textField('Add-on name (optional)', 'addonName', record.addonName || '', 'text', 'placeholder="e.g. Critical illness rider"')}
        ${selectField('Status', 'status', ENDORSEMENT_STATUSES, record.status || 'Pending')}
        ${areaField('Description', 'description', record.description || '', 3)}`
    }),
    onMount: (dialog, finish) => {
      const form = dialog.querySelector('[data-modal-form]');
      const policySelect = form.elements.policyId;
      // Show readable policy numbers rather than opaque internal IDs.
      [...policySelect.options].forEach((option, index) => {
        option.textContent = `${policies[index].number} — ${policies[index].holder.name}`;
      });
      dialog.querySelector('[data-modal-value="cancel"]').addEventListener('click', () => finish(null));

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const errors = {};
        if (!isValidDate(data.effectiveDate)) errors.effectiveDate = 'Enter a valid effective date.';
        if (!data.description.trim()) errors.description = 'Describe the change being recorded.';
        if (!Number.isFinite(Number(data.premiumImpact))) errors.premiumImpact = 'Enter a valid amount.';
        if (!showErrors(form, errors)) return;

        const target = getPolicy(data.policyId);
        if (!target) { toast('That policy no longer exists', 'error'); finish(null); return; }
        const impact = Number(data.premiumImpact) || 0;
        const previous = existing && target.id === policy.id ? existing : null;
        const previouslyApplied = previous ? Boolean(previous.applied) : false;
        const nowApplied = data.status === 'Approved';

        mutatePolicy(target.id, (item) => {
          if (previous) {
            Object.assign(previous, {
              type: data.type, effectiveDate: data.effectiveDate, status: data.status,
              premiumImpact: impact, addonName: data.addonName.trim(),
              description: data.description.trim()
            });
          } else {
            item.endorsements.unshift({
              id: uid('end'), type: data.type, effectiveDate: data.effectiveDate,
              status: data.status, premiumImpact: impact, addonName: data.addonName.trim(),
              description: data.description.trim(), applied: nowApplied,
              addonApplied: false, createdAt: todayISO()
            });
          }
          const recordToAdjust = previous || item.endorsements[0];
          // Apply or reverse the financial effect exactly once, based on the
          // stored `applied` flag, so repeated edits cannot double-count it.
          const delta = (nowApplied ? 1 : 0) - (previouslyApplied ? 1 : 0);
          item.premium.amount = Math.max(0, Number(item.premium.amount) + delta * impact);

          const addons = item.coverage.addons || [];
          if (nowApplied && data.addonName.trim() && !recordToAdjust.addonApplied && !addons.includes(data.addonName.trim())) {
            addons.push(data.addonName.trim());
            recordToAdjust.addonApplied = true;
          } else if (!nowApplied && recordToAdjust.addonApplied && data.addonName.trim()) {
            const index = addons.indexOf(data.addonName.trim());
            if (index !== -1) addons.splice(index, 1);
            recordToAdjust.addonApplied = false;
          }
          recordToAdjust.applied = nowApplied;
          item.coverage.addons = addons;
          item.activity.unshift({
            id: uid('act'), date: todayISO(),
            text: `${existing ? 'Endorsement updated' : 'Endorsement added'}: ${data.type} (${data.status})`,
            kind: 'endorsement'
          });
        });

        toast(existing ? 'Endorsement updated' : `Endorsement added to ${target.number}`, 'success');
        finish(true);
      });
    }
  });
}

/* --------------------------------- payment ----------------------------------- */

export function openPaymentModal(policyId = null) {
  const policies = listPolicies();
  if (!policies.length) { toast('Create a policy before recording a payment', 'info'); return Promise.resolve(false); }
  const policy = policyId ? getPolicy(policyId) : policies[0];
  if (!policy) return Promise.resolve(false);

  return openModal({
    title: 'Record payment',
    subtitle: 'Simulated payment — no money is transferred.',
    size: 'lg',
    body: modalShell({
      title: 'Payment',
      confirmLabel: 'Record payment',
      fields: `${selectField('Policy', 'policyId', policies.map((p) => p.id), policy.id)}${textField('Amount (USD)', 'amount', policy.premium.amount, 'number', 'min="0.01" step="0.01" required')}
        ${textField('Payment date', 'date', todayISO(), 'date', 'required')}
        ${selectField('Method', 'method', PAYMENT_METHODS, 'Card')}
        ${selectField('Status', 'status', PREMIUM_STATUSES, 'Paid')}
        ${areaField('Reference / note', 'note', '', 2)}`
    }),
    onMount: (dialog, finish) => {
      const form = dialog.querySelector('[data-modal-form]');
      const select = form.elements.policyId;
      [...select.options].forEach((option, index) => {
        option.textContent = `${policies[index].number} — ${policies[index].holder.name}`;
      });
      dialog.querySelector('[data-modal-value="cancel"]').addEventListener('click', () => finish(null));
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const errors = {};
        if (!(Number(data.amount) > 0)) errors.amount = 'Enter an amount greater than zero.';
        if (!isValidDate(data.date)) errors.date = 'Enter a valid payment date.';
        if (!showErrors(form, errors)) return;

        mutatePolicy(data.policyId, (item) => {
          item.premium.paymentHistory.unshift({
            id: uid('pay'), amount: Number(data.amount), date: data.date,
            method: data.method, status: data.status, note: data.note.trim()
          });
          item.premium.status = data.status;
          if (data.status === 'Paid') item.premium.lastPaymentDate = data.date;
          item.activity.unshift({
            id: uid('act'), date: todayISO(),
            text: `Payment of ${fmtMoney(data.amount)} recorded (${data.method}, ${data.status})`,
            kind: 'payment'
          });
        });
        toast(`Payment of ${fmtMoney(data.amount)} recorded`, 'success');
        finish(true);
      });
    }
  });
}

/* --------------------------------- renewal ----------------------------------- */

export function openRenewalModal(policyId = null) {
  const policies = listPolicies().filter((p) => ['Active', 'Renewed', 'Expired', 'Pending'].includes(p.status));
  if (!policies.length) { toast('No policies available to renew', 'info'); return Promise.resolve(false); }
  const policy = policyId ? getPolicy(policyId) : policies[0];
  if (!policy) return Promise.resolve(false);
  const suggestedPremium = Math.round(Number(policy.premium.amount) * 1.05 * 100) / 100;

  return openModal({
    title: 'Renew policy',
    subtitle: `${policy.number} · currently expires ${fmtDate(policy.dates.endDate)}`,
    size: 'lg',
    body: modalShell({
      title: 'Renewal',
      confirmLabel: 'Confirm renewal',
      fields: `${selectField('Policy', 'policyId', policies.map((p) => p.id), policy.id)}${textField('New start date', 'startDate', policy.dates.endDate, 'date', 'required')}
        ${textField('New end date', 'endDate', addYearsISO(policy.dates.endDate, 1), 'date', 'required')}
        ${textField('Renewed premium (USD)', 'premium', suggestedPremium, 'number', 'min="0.01" step="0.01" required')}
        ${areaField('Renewal note', 'note', 'Renewed for a further term.', 2)}`
    }),
    onMount: (dialog, finish) => {
      const form = dialog.querySelector('[data-modal-form]');
      const select = form.elements.policyId;
      [...select.options].forEach((option, index) => {
        option.textContent = `${policies[index].number} — ${policies[index].holder.name}`;
      });
      dialog.querySelector('[data-modal-value="cancel"]').addEventListener('click', () => finish(null));
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const errors = {};
        if (!isValidDate(data.startDate)) errors.startDate = 'Enter a valid start date.';
        if (!isValidDate(data.endDate)) errors.endDate = 'Enter a valid end date.';
        if (isValidDate(data.startDate) && isValidDate(data.endDate) && data.endDate <= data.startDate) {
          errors.endDate = 'End date must be after the start date.';
        }
        if (!(Number(data.premium) > 0)) errors.premium = 'Enter a premium greater than zero.';
        if (!showErrors(form, errors)) return;

        mutatePolicy(data.policyId, (item) => {
          item.renewals.unshift({
            id: uid('ren'), renewedOn: todayISO(), startDate: data.startDate,
            endDate: data.endDate, premium: Number(data.premium), note: data.note.trim()
          });
          item.dates.startDate = data.startDate;
          item.dates.endDate = data.endDate;
          item.premium.amount = Number(data.premium);
          item.premium.status = 'Pending';
          item.status = 'Active';
          item.activity.unshift({
            id: uid('act'), date: todayISO(),
            text: `Policy renewed to ${fmtDate(data.endDate)} at ${fmtMoney(data.premium)}`,
            kind: 'renewal'
          });
        });
        toast('Policy renewed and dates updated', 'success');
        finish(true);
      });
    }
  });
}

export function sendReminder(policyId) {
  const policy = getPolicy(policyId);
  if (!policy) return;
  mutatePolicy(policy.id, (item) => {
    item.reminders.unshift({ id: uid('rem'), sentAt: todayISO(), note: 'Simulated renewal reminder' });
    item.activity.unshift({
      id: uid('act'), date: todayISO(), text: 'Renewal reminder simulated', kind: 'reminder'
    });
  });
  toast(`Reminder simulated for ${policy.number} — no email was sent`, 'info');
}

/* ------------------------------- cancellation -------------------------------- */

export function openCancellationModal(policyId = null) {
  const policies = listPolicies().filter((p) => p.status !== 'Cancelled');
  if (!policies.length) { toast('No policies available to cancel', 'info'); return Promise.resolve(false); }
  const policy = policyId ? getPolicy(policyId) : policies[0];
  if (!policy || policy.status === 'Cancelled') return Promise.resolve(false);

  return openModal({
    title: 'Cancel policy',
    subtitle: 'This changes the policy status and records the cancellation.',
    size: 'lg',
    body: modalShell({
      title: 'Cancellation',
      confirmLabel: 'Confirm cancellation',
      danger: true,
      fields: `${selectField('Policy', 'policyId', policies.map((p) => p.id), policy.id)}${selectField('Reason', 'reason', CANCELLATION_REASONS, 'Customer request')}
        ${textField('Effective date', 'effectiveDate', todayISO(), 'date', 'required')}
        ${areaField('Cancellation notes', 'note', '', 3)}`
    }),
    onMount: (dialog, finish) => {
      const form = dialog.querySelector('[data-modal-form]');
      const select = form.elements.policyId;
      [...select.options].forEach((option, index) => {
        option.textContent = `${policies[index].number} — ${policies[index].holder.name}`;
      });
      dialog.querySelector('[data-modal-value="cancel"]').addEventListener('click', () => finish(null));
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        if (!isValidDate(data.effectiveDate)) {
          const error = form.querySelector('[data-error-for="effectiveDate"]');
          error.textContent = 'Enter a valid effective date.';
          error.hidden = false;
          form.elements.effectiveDate.classList.add('is-invalid');
          return;
        }
        mutatePolicy(data.policyId, (item) => {
          item.cancellations.unshift({
            id: uid('can'), reason: data.reason, effectiveDate: data.effectiveDate,
            note: data.note.trim(), createdAt: todayISO()
          });
          item.status = 'Cancelled';
          item.activity.unshift({
            id: uid('act'), date: todayISO(),
            text: `Policy cancelled — ${data.reason}`, kind: 'status'
          });
        });
        toast('Policy cancelled and status updated', 'success');
        finish(true);
      });
    }
  });
}

export function deleteEndorsement(policyId, endorsementId) {
  mutatePolicy(policyId, (policy) => {
    const index = (policy.endorsements || []).findIndex((item) => item.id === endorsementId);
    if (index === -1) return;
    const [removed] = policy.endorsements.splice(index, 1);
    if (removed.applied) {
      policy.premium.amount = Math.max(0, Number(policy.premium.amount) - Number(removed.premiumImpact || 0));
      if (removed.addonApplied && removed.addonName) {
        const addonIndex = (policy.coverage.addons || []).indexOf(removed.addonName);
        if (addonIndex !== -1) policy.coverage.addons.splice(addonIndex, 1);
      }
    }
    policy.activity.unshift({ id: uid('act'), date: todayISO(), text: 'Endorsement removed', kind: 'endorsement' });
  });
}
