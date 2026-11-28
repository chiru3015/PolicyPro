// Demonstration authentication. Credentials live in the browser only; the UI
// says so explicitly so nobody mistakes this for a real security boundary.

import { icon } from '../ui.js';
import { signIn, signInAsDemo, registerUser } from '../store.js';
import { escapeHtml } from '../utils.js';

function brandPanel() {
  return `<section class="auth-brand" aria-label="About PolicyPro">
    <div class="auth-brand-top">
      <span class="brand-lockup">${icon('shield', 22)}<span>Policy<span class="brand-accent">Pro</span></span></span>
      <span class="auth-tag">Data Alcott Systems</span>
    </div>
    <div class="auth-brand-body">
      <span class="auth-pill">${icon('sparkles', 14)} Policy administration, simplified</span>
      <h2>Every policy, payment and renewal in one calm workspace.</h2>
      <p>Manage the full policy lifecycle — from application and endorsements to renewals, cancellations and reporting.</p>
      <ul class="auth-features">
        <li>${icon('check', 16)} Complete policy register and lifecycle history</li>
        <li>${icon('check', 16)} Renewal tracking and simulated reminders</li>
        <li>${icon('check', 16)} Premium ledger with CSV and print-ready reports</li>
      </ul>
    </div>
    <p class="auth-brand-foot">Demonstration system · Task WD-INS-003 · Student DAS-INS-003</p>
  </section>`;
}

function formField({ label, name, type = 'text', placeholder = '', autocomplete = '', required = true, hint = '' }) {
  return `<div class="field">
    <label for="${name}">${escapeHtml(label)}</label>
    <input id="${name}" name="${name}" type="${type}" placeholder="${escapeHtml(placeholder)}"
      autocomplete="${escapeHtml(autocomplete)}" ${required ? 'required' : ''} />
    ${hint ? `<small class="field-hint">${escapeHtml(hint)}</small>` : ''}
  </div>`;
}

export function render(mode = 'signin') {
  const isRegister = mode === 'register';
  return `<div class="auth-layout">
    ${brandPanel()}
    <section class="auth-form-panel">
      <div class="auth-form-wrap">
        <div class="auth-mobile-brand">${icon('shield', 20)}<span>Policy<span class="brand-accent">Pro</span></span></div>
        <p class="eyebrow">${isRegister ? 'Get started' : 'Welcome back'}</p>
        <h1>${isRegister ? 'Create your demo account' : 'Sign in to your workspace'}</h1>
        <p class="page-subtitle">${isRegister
          ? 'Set up a local account to explore PolicyPro. Your details stay in this browser.'
          : 'Enter your credentials to continue to the policy administration workspace.'}</p>

        <div class="notice notice--info auth-notice">
          ${icon('info', 18)}
          <div><strong>Demonstration only.</strong> Client-side authentication stores credentials in your browser and is not secure. Never use a real password.</div>
        </div>

        <form data-form="auth" class="auth-form" novalidate>
          <div class="form-alert" data-role="alert" hidden></div>
          ${isRegister ? formField({ label: 'Full name', name: 'name', placeholder: 'Avery Morgan', autocomplete: 'name' }) : ''}
          ${formField({ label: 'Email address', name: 'email', type: 'email', placeholder: 'you@example.com', autocomplete: 'email' })}
          ${formField({
            label: 'Password', name: 'password', type: 'password', placeholder: 'At least 8 characters',
            autocomplete: isRegister ? 'new-password' : 'current-password',
            hint: isRegister ? 'Use at least 8 characters with a letter and a number.' : ''
          })}
          ${isRegister ? formField({ label: 'Confirm password', name: 'confirm', type: 'password', placeholder: 'Repeat your password', autocomplete: 'new-password' }) : ''}
          <button type="submit" class="btn btn--primary btn--block" data-role="submit">
            ${isRegister ? 'Create account' : 'Sign in'} ${icon('arrow-right', 16)}
          </button>
        </form>

        ${!isRegister ? `<div class="demo-credentials">
          <div class="demo-credentials-head">${icon('user', 16)} Demo account</div>
          <dl><div><dt>Email</dt><dd>admin@policypro.demo</dd></div>
          <div><dt>Password</dt><dd>Demo1234</dd></div></dl>
          <button type="button" class="btn btn--secondary btn--block btn--sm" data-action="demo-login">${icon('sparkles', 15)} Use demo account</button>
        </div>` : ''}

        <p class="auth-switch">${isRegister
          ? 'Already have an account? <a href="#/signin">Sign in</a>'
          : 'New to PolicyPro? <a href="#/register">Create a demo account</a>'}</p>
      </div>
    </section>
  </div>`;
}

export function mount(root, mode) {
  const alertBox = root.querySelector('[data-role="alert"]');
  const submitButton = root.querySelector('[data-role="submit"]');

  function showError(message) {
    alertBox.textContent = message;
    alertBox.hidden = false;
    alertBox.setAttribute('role', 'alert');
  }

  root.querySelector('[data-action="demo-login"]')?.addEventListener('click', () => {
    try {
      signInAsDemo();
      location.hash = '#/dashboard';
    } catch (error) {
      showError(error.message);
    }
  });

  root.querySelector('form[data-form="auth"]').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    alertBox.hidden = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Please wait…';
    // A short pause keeps the loading state perceptible without pretending
    // that a network request is happening.
    setTimeout(() => {
      try {
        if (mode === 'register') registerUser(data);
        else signIn(data.email, data.password);
        location.hash = '#/dashboard';
      } catch (error) {
        showError(error.message);
        submitButton.disabled = false;
        submitButton.innerHTML = `${mode === 'register' ? 'Create account' : 'Sign in'} ${icon('arrow-right', 16)}`;
      }
    }, 260);
  });
}
