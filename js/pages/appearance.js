// Appearance preferences and local data controls.

import { getTheme, setTheme, resetDemoData } from '../store.js';
import { pageHeader, icon, toast, confirmDialog, bindActions, requestRefresh } from '../ui.js';
import { escapeHtml } from '../utils.js';

export function render() {
  const theme = getTheme();
  return `${pageHeader({
    eyebrow: 'Preferences',
    title: 'Appearance',
    subtitle: 'Choose how PolicyPro looks. Your preference is saved in this browser.'
  })}

  <section class="card settings-card">
    <div class="card-head"><div><h2>Colour theme</h2><p class="card-subtitle">Applied across every screen and remembered on your next visit</p></div><span class="tag-soft">Current: ${escapeHtml(theme === 'dark' ? 'Dark' : 'Light')}</span></div>
    <div class="theme-grid">
      <button type="button" class="theme-option ${theme === 'light' ? 'is-selected' : ''}" data-action="set-theme" data-theme="light" aria-pressed="${theme === 'light'}">
        <span class="theme-preview theme-preview--light"><span class="preview-bar"></span><span class="preview-blocks"><i></i><i></i><i></i></span></span>
        <span class="theme-meta">${icon('sun', 17)}<strong>Light</strong><small>Clean, bright and familiar</small></span>
        <span class="theme-check">${icon('check', 15)}</span>
      </button>
      <button type="button" class="theme-option ${theme === 'dark' ? 'is-selected' : ''}" data-action="set-theme" data-theme="dark" aria-pressed="${theme === 'dark'}">
        <span class="theme-preview theme-preview--dark"><span class="preview-bar"></span><span class="preview-blocks"><i></i><i></i><i></i></span></span>
        <span class="theme-meta">${icon('moon', 17)}<strong>Dark</strong><small>Low-glare, high contrast</small></span>
        <span class="theme-check">${icon('check', 15)}</span>
      </button>
    </div>
  </section>

  <div class="settings-grid">
    <section class="card settings-card">
      <div class="card-head"><div><h2>Local data</h2><p class="card-subtitle">Everything is stored in your browser</p></div></div>
      <p class="settings-copy">Policies, payments, endorsements and preferences are saved with LocalStorage. Clearing your browser data removes them permanently. There is no server, account sync or backup.</p>
      <button type="button" class="btn btn--danger-outline" data-action="reset">${icon('refresh', 16)} Reset demonstration data</button>
    </section>

    <section class="card settings-card">
      <div class="card-head"><div><h2>Accessibility</h2><p class="card-subtitle">Built for keyboard and screen reader use</p></div></div>
      <ul class="feature-list">
        <li>${icon('check', 15)} Visible focus indicators on all controls</li>
        <li>${icon('check', 15)} Labelled dialogs with focus trapping</li>
        <li>${icon('check', 15)} Responsive layouts from 320px upward</li>
        <li>${icon('check', 15)} High-contrast status badges</li>
      </ul>
    </section>
  </div>`;
}

export function mount(root) {
  bindActions(root, {
    'set-theme': (trigger) => {
      const value = setTheme(trigger.dataset.theme);
      root.querySelectorAll('[data-action="set-theme"]').forEach((option) => {
        const selected = option.dataset.theme === value;
        option.classList.toggle('is-selected', selected);
        option.setAttribute('aria-pressed', String(selected));
      });
      root.querySelector('.tag-soft').textContent = `Current: ${value === 'dark' ? 'Dark' : 'Light'}`;
      toast(`${value === 'dark' ? 'Dark' : 'Light'} theme applied`, 'success');
    },
    reset: async () => {
      const confirmed = await confirmDialog({
        title: 'Reset demonstration data?',
        message: 'All policies, payments, endorsements and other changes will be replaced with the original sample records. Your account and theme stay unchanged.',
        confirmLabel: 'Reset data', danger: true
      });
      if (!confirmed) return;
      resetDemoData();
      toast('Demonstration data restored', 'success');
      requestRefresh();
    }
  });
}
