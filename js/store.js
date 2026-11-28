// Single source of truth for persisted data. Every screen reads from here, so
// dashboard totals, lists and reports always agree with one another.

import { seedPolicies, seedUsers } from './seed.js';
import { uid, todayISO, isValidEmail } from './utils.js';

const KEYS = {
  policies: 'policypro.policies.v1',
  users: 'policypro.users.v1',
  session: 'policypro.session.v1',
  theme: 'policypro.theme.v1'
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(fallback) ? (Array.isArray(parsed) ? parsed : fallback) : parsed ?? fallback;
  } catch (error) {
    console.warn(`Unable to read ${key}; using defaults.`, error);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Unable to persist ${key}.`, error);
    return false;
  }
}

export function initStore() {
  if (localStorage.getItem(KEYS.policies) === null) write(KEYS.policies, seedPolicies());
  if (localStorage.getItem(KEYS.users) === null) write(KEYS.users, seedUsers());
}

/* ---------------------------------- policies --------------------------------- */

export function listPolicies() {
  return read(KEYS.policies, []);
}

export function getPolicy(id) {
  return listPolicies().find((policy) => policy.id === id) ?? null;
}

export function nextPolicyNumber() {
  const year = new Date().getFullYear();
  const numbers = listPolicies()
    .map((policy) => Number(String(policy.number || '').split('-').pop()))
    .filter((n) => Number.isFinite(n));
  const next = Math.max(0, ...numbers) + 1;
  return `PP-${year}-${String(next).padStart(4, '0')}`;
}

export function createPolicy(details) {
  const policies = listPolicies();
  const now = todayISO();
  const policy = {
    id: uid('pol'),
    number: details.number || nextPolicyNumber(),
    type: details.type,
    status: details.status,
    holder: { ...details.holder },
    coverage: {
      sumAssured: Number(details.coverage.sumAssured),
      deductible: Number(details.coverage.deductible) || 0,
      description: details.coverage.description.trim(),
      addons: [...(details.coverage.addons || [])]
    },
    premium: {
      amount: Number(details.premium.amount),
      frequency: details.premium.frequency,
      status: details.premium.status,
      dueDate: details.premium.dueDate,
      paymentHistory: []
    },
    dates: { ...details.dates },
    terms: {
      termMonths: Number(details.terms.termMonths) || 12,
      notes: details.terms.notes.trim()
    },
    endorsements: [],
    renewals: [],
    cancellations: [],
    reminders: [],
    activity: [{ id: uid('act'), date: now, text: 'Policy created', kind: 'create' }],
    createdAt: now,
    updatedAt: now
  };
  policies.push(policy);
  write(KEYS.policies, policies);
  return policy;
}

// Mutating through one function keeps updatedAt and activity consistent no
// matter which module made the change.
export function mutatePolicy(id, mutator) {
  const policies = listPolicies();
  const index = policies.findIndex((policy) => policy.id === id);
  if (index === -1) return null;
  const policy = policies[index];
  const result = mutator(policy);
  policy.updatedAt = todayISO();
  policies[index] = policy;
  return write(KEYS.policies, policies) ? (result ?? policy) : null;
}

export function deletePolicy(id) {
  const remaining = listPolicies().filter((policy) => policy.id !== id);
  return write(KEYS.policies, remaining);
}

export function resetDemoData() {
  write(KEYS.policies, seedPolicies());
}

/* ----------------------------------- users ----------------------------------- */

export function listUsers() {
  return read(KEYS.users, []);
}

export function signIn(email, password) {
  const user = listUsers().find((item) => item.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!user || user.password !== password) {
    throw new Error('The email or password you entered is incorrect.');
  }
  const session = { userId: user.id, name: user.name, email: user.email, role: user.role, loginAt: todayISO() };
  write(KEYS.session, session);
  return session;
}

export function signInAsDemo() {
  return signIn('admin@policypro.demo', 'Demo1234');
}

export function registerUser(details) {
  const name = String(details.name || '').trim();
  const email = String(details.email || '').trim().toLowerCase();
  const password = String(details.password || '');
  const confirm = String(details.confirm || '');

  if (name.length < 2) throw new Error('Enter your full name (at least 2 characters).');
  if (!isValidEmail(email)) throw new Error('Enter a valid email address.');
  if (listUsers().some((user) => user.email.toLowerCase() === email)) {
    throw new Error('An account with that email already exists.');
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error('Password must be at least 8 characters and include a letter and a number.');
  }
  if (password !== confirm) throw new Error('Passwords do not match.');

  const users = listUsers();
  const user = {
    id: uid('usr'), name, email, password,
    role: 'Policy Administrator', createdAt: todayISO()
  };
  users.push(user);
  if (!write(KEYS.users, users)) throw new Error('Could not save your account. Check browser storage settings.');
  const session = { userId: user.id, name: user.name, email: user.email, role: user.role, loginAt: todayISO() };
  write(KEYS.session, session);
  return session;
}

export function getSession() {
  return read(KEYS.session, null);
}

export function signOut() {
  localStorage.removeItem(KEYS.session);
}

/* ----------------------------------- theme ----------------------------------- */

export function getTheme() {
  return read(KEYS.theme, 'light') === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme) {
  const value = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = value;
  write(KEYS.theme, value);
  return value;
}
