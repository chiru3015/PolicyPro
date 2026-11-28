// Presentation primitives: icons, badges, toasts, empty states and accessible
// dialogs. Modals are created fresh and torn down completely, which keeps
// keyboard handlers from stacking up across repeated use.

import { escapeHtml } from './utils.js';
export { bindActions } from './utils.js';

const ICONS = {
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  'x-circle': '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
  wallet: '<rect x="2" y="5" width="20" height="15" rx="2"/><path d="M2 10h20"/><path d="M17 15h2"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 0 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  alert: '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 18h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'arrow-left': '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  'arrow-right': '<path d="M5 12h14M12 5l7 7-7 7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><path d="M5 17v2h2v-2M17 17v2h2v-2"/><circle cx="7" cy="13" r="1"/><circle cx="17" cy="13" r="1"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5a2.1 2.1 0 0 0-3-3L13 8 4.8 6.2a1 1 0 0 0-1 1.6l5.4 4-2.6 2.6-2.6-.5L2 15.9l3 1.7 1.7 3 1-1-.5-2.6 2.6-2.6 4 5.4a1 1 0 0 0 1.6-1Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
  'map-pin': '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M7 3v6h8V3M7 21v-8h10v8"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  tag: '<path d="M20.6 13.4 12 22l-9-9V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7Z"/>'
};

export function icon(name, size = 20, className = '') {
  const content = ICONS[name] || ICONS.info;
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${content}</svg>`;
}

export function badge(text, tone = 'neutral') {
  return `<span class="badge badge--${escapeHtml(tone)}">${escapeHtml(text)}</span>`;
}

// Ask the router to re-render the current view after data changes without
// creating a circular dependency between page modules and the app shell.
export function requestRefresh() {
  window.dispatchEvent(new Event('policypro:refresh'));
}

export function toast(message, type = 'success') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  const symbol = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
  el.innerHTML = `${icon(symbol, 18)}<span>${escapeHtml(message)}</span>`;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.innerHTML = icon('close', 14);
  close.addEventListener('click', () => dismiss());
  el.appendChild(close);
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  const timer = setTimeout(dismiss, 4500);
  function dismiss() {
    clearTimeout(timer);
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 220);
  }
}

export function pageHeader({ eyebrow = '', title, subtitle = '', actions = '' }) {
  return `<div class="page-header">
    <div class="page-heading">
      ${eyebrow ? `<p class="eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="page-subtitle">${escapeHtml(subtitle)}</p>` : ''}
    </div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </div>`;
}

export function emptyState({ title, message, actionLabel = '', actionHref = '', iconName = 'file' }) {
  return `<div class="empty-state">
    <div class="empty-icon">${icon(iconName, 26)}</div>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(message)}</p>
    ${actionLabel && actionHref ? `<a class="btn btn--primary btn--sm" href="${escapeHtml(actionHref)}">${escapeHtml(actionLabel)}</a>` : ''}
  </div>`;
}

export function openModal({ title, subtitle = '', body = '', actions = [], size = 'md', onMount }) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    const previousFocus = document.activeElement;
    let settled = false;

    root.innerHTML = `
      <div class="modal-overlay" data-overlay>
        <section class="modal modal--${escapeHtml(size)}" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-subtitle">
          <header class="modal-head">
            <div>
              <h2 id="modal-title">${escapeHtml(title)}</h2>
              ${subtitle ? `<p id="modal-subtitle">${escapeHtml(subtitle)}</p>` : ''}
            </div>
            <button type="button" class="icon-btn" data-modal-close aria-label="Close dialog">${icon('close', 18)}</button>
          </header>
          <div class="modal-body">${body}</div>
          ${actions.length ? `<footer class="modal-foot">${actions.map((action, index) => `
            <button type="button" class="btn btn--${escapeHtml(action.variant || 'secondary')}" data-modal-value="${escapeHtml(action.value ?? String(index))}">
              ${action.icon ? icon(action.icon, 16) : ''}${escapeHtml(action.label)}
            </button>`).join('')}</footer>` : ''}
        </section>
      </div>`;

    const overlay = root.querySelector('[data-overlay]');
    const dialog = root.querySelector('.modal');

    function finish(value) {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeydown, true);
      root.innerHTML = '';
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      resolve(value);
    }

    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        finish(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...dialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeydown, true);
    overlay.addEventListener('mousedown', (event) => { if (event.target === overlay) finish(null); });
    root.querySelector('[data-modal-close]').addEventListener('click', () => finish(null));
    root.querySelectorAll('[data-modal-value]').forEach((button) => {
      button.addEventListener('click', () => finish(button.dataset.modalValue));
    });
    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      const focusTarget = dialog.querySelector('[autofocus], input, select, textarea, .btn--primary') || dialog.querySelector('[data-modal-close]');
      if (focusTarget) focusTarget.focus();
    });
    if (typeof onMount === 'function') onMount(dialog, finish);
  });
}

export function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return openModal({
    title,
    subtitle: '',
    size: 'sm',
    body: `<p class="modal-message">${escapeHtml(message)}</p>`,
    actions: [
      { label: cancelLabel, value: 'cancel', variant: 'secondary' },
      { label: confirmLabel, value: 'confirm', variant: danger ? 'danger' : 'primary' }
    ]
  }).then((value) => value === 'confirm');
}
