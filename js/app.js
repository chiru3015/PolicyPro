// Application shell and hash router. Each page module owns its own markup and
// listeners; this file only decides which page to show and manages global UI.

import { initStore, getSession, signOut, getTheme, setTheme } from './store.js';
import { NAV_ITEMS } from './constants.js';
import { icon, toast, confirmDialog } from './ui.js';
import { escapeHtml, initials } from './utils.js';

import * as auth from './pages/auth.js';
import * as dashboard from './pages/dashboard.js';
import * as policies from './pages/policies.js';
import * as policyDetail from './pages/policy-detail.js';
import * as endorsements from './pages/endorsements.js';
import * as renewals from './pages/renewals.js';
import * as cancellations from './pages/cancellations.js';
import * as premiums from './pages/premiums.js';
import * as reports from './pages/reports.js';
import * as appearance from './pages/appearance.js';

const view = document.getElementById('view');
const authShell = document.getElementById('auth-shell');
const appShell = document.getElementById('app-shell');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebar-overlay');
let topbar = document.getElementById('topbar');

function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/dashboard';
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return { path, params: new URLSearchParams(queryPart || '') };
}

function resolvePage(route) {
  const { path, params } = route;
  if (path === '/signin' || path === '/register') {
    return { module: auth, mode: path === '/register' ? 'register' : 'signin', auth: true };
  }
  if (path === '/dashboard') return { module: dashboard, nav: '/dashboard', title: 'Dashboard' };
  if (path === '/policies') {
    return { module: policies, render: 'renderList', mount: 'mountList', nav: '/policies', title: 'Policies', ctx: { params } };
  }
  if (path === '/policies/new') {
    return { module: policies, render: 'renderForm', mount: 'mountForm', nav: '/policies', title: 'New policy', ctx: {} };
  }
  const editMatch = path.match(/^\/policies\/([^/]+)\/edit$/);
  if (editMatch) {
    return { module: policies, render: 'renderForm', mount: 'mountForm', nav: '/policies', title: 'Edit policy', ctx: { id: decodeURIComponent(editMatch[1]) } };
  }
  const detailMatch = path.match(/^\/policy\/([^/]+)$/);
  if (detailMatch) {
    return { module: policyDetail, nav: '/policies', title: 'Policy detail', ctx: { id: decodeURIComponent(detailMatch[1]) } };
  }
  const simple = {
    '/endorsements': ['endorsements', endorsements, 'Endorsements'],
    '/renewals': ['renewals', renewals, 'Renewals'],
    '/cancellations': ['cancellations', cancellations, 'Cancellations'],
    '/premiums': ['premiums', premiums, 'Premiums'],
    '/reports': ['reports', reports, 'Reports'],
    '/appearance': ['appearance', appearance, 'Appearance']
  }[path];
  if (simple) return { module: simple[1], nav: path, title: simple[2] };
  return { module: dashboard, nav: '/dashboard', title: 'Dashboard' };
}

function renderSidebar(session, activeNav) {
  const items = NAV_ITEMS.map((item) => `<a class="side-link ${item.path === activeNav ? 'is-active' : ''}" href="#${item.path}" ${item.path === activeNav ? 'aria-current="page"' : ''}>
      ${icon(item.icon, 18)}<span>${escapeHtml(item.label)}</span>
    </a>`).join('');
  sidebar.innerHTML = `
    <div class="sidebar-head">
      <a class="brand" href="#/dashboard" aria-label="PolicyPro home">${icon('shield', 22)}<span>Policy<span class="brand-accent">Pro</span></span></a>
      <button type="button" class="icon-btn sidebar-close" data-shell="close-sidebar" aria-label="Close navigation">${icon('close', 18)}</button>
    </div>
    <div class="sidebar-section">Workspace</div>
    <nav class="side-nav" aria-label="Primary">${items}</nav>
    <div class="sidebar-foot">
      <div class="sidebar-user">
        <span class="avatar" aria-hidden="true">${escapeHtml(initials(session.name))}</span>
        <div><strong>${escapeHtml(session.name)}</strong><span>${escapeHtml(session.role)}</span></div>
      </div>
      <button type="button" class="side-link side-link--button" data-shell="signout">${icon('logout', 18)}<span>Sign out</span></button>
    </div>`;
}

function renderTopbar(title, session) {
  const currentTheme = getTheme();
  topbar = document.getElementById('topbar');
  topbar.innerHTML = `<div class="topbar-left">
      <button type="button" class="icon-btn menu-btn" data-shell="toggle-sidebar" aria-label="Open navigation" aria-expanded="false">${icon('menu', 20)}</button>
      <div class="topbar-title"><strong>${escapeHtml(title)}</strong><span>Insurance policy administration</span></div>
    </div>
    <div class="topbar-right">
      <button type="button" class="icon-btn" data-shell="theme-toggle" aria-label="Switch to ${currentTheme === 'dark' ? 'light' : 'dark'} theme" title="Switch theme">${icon(currentTheme === 'dark' ? 'sun' : 'moon', 18)}</button>
      <a class="btn btn--primary btn--sm topbar-new" href="#/policies/new">${icon('plus', 15)} New policy</a>
      <div class="topbar-user" title="${escapeHtml(session.email)}"><span class="avatar avatar--sm" aria-hidden="true">${escapeHtml(initials(session.name))}</span><span>${escapeHtml(session.name.split(' ')[0])}</span></div>
    </div>`;
}

function closeSidebar() {
  sidebar.classList.remove('is-open');
  overlay.hidden = true;
  topbar.querySelector('.menu-btn')?.setAttribute('aria-expanded', 'false');
}

function renderRoute() {
  const route = parseRoute();
  const session = getSession();
  const target = resolvePage(route);
  const isAuthPage = Boolean(target.auth);

  if (!session && !isAuthPage) {
    location.replace('#/signin');
    return;
  }
  if (session && isAuthPage) {
    location.replace('#/dashboard');
    return;
  }

  if (isAuthPage) {
    closeSidebar();
    appShell.hidden = true;
    authShell.hidden = false;
    authShell.innerHTML = auth.render(target.mode);
    auth.mount(authShell, target.mode);
    document.title = `${target.mode === 'register' ? 'Create account' : 'Sign in'} · PolicyPro`;
    return;
  }

  authShell.hidden = true;
  authShell.innerHTML = '';
  appShell.hidden = false;
  renderSidebar(session, target.nav || '');
  renderTopbar(target.title, session);
  closeSidebar();

  const ctx = target.ctx || {};
  view.innerHTML = (target.module[target.render || 'render'])(ctx);
  const mountFn = target.module[target.mount || 'mount'];
  if (typeof mountFn === 'function') mountFn(view, ctx);
  window.scrollTo({ top: 0, behavior: 'instant' });
  document.title = `${target.title} · PolicyPro`;
}

// Shell controls use data-shell attributes so they can be attached once for
// the lifetime of the page, even though the topbar itself is re-rendered.
appShell.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-shell]');
  if (!trigger) return;
  const action = trigger.dataset.shell;
  if (action === 'toggle-sidebar') {
    const open = !sidebar.classList.contains('is-open');
    sidebar.classList.toggle('is-open', open);
    overlay.hidden = !open;
    topbar.querySelector('.menu-btn')?.setAttribute('aria-expanded', String(open));
  } else if (action === 'close-sidebar') {
    closeSidebar();
  } else if (action === 'theme-toggle') {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    renderTopbar(resolvePage(parseRoute()).title || 'Dashboard', getSession());
    toast(`${next === 'dark' ? 'Dark' : 'Light'} theme applied`, 'success');
  } else if (action === 'signout') {
    confirmDialog({
      title: 'Sign out?',
      message: 'You will return to the sign-in screen. Your data stays in this browser.',
      confirmLabel: 'Sign out'
    }).then((confirmed) => {
      if (!confirmed) return;
      signOut();
      location.hash = '#/signin';
    });
  }
});

overlay.addEventListener('click', closeSidebar);
window.addEventListener('hashchange', renderRoute);
window.addEventListener('policypro:refresh', renderRoute);

initStore();
document.documentElement.dataset.theme = getTheme();
if (!location.hash) location.replace('#/dashboard');
renderRoute();
document.getElementById('boot').remove();
