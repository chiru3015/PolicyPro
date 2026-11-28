// Shared vocabularies and display metadata. Keeping these in one place makes
// status colours, filters and form options consistent across every screen.

export const POLICY_TYPES = ['Life', 'Health', 'Auto', 'Home', 'Travel', 'Business'];
export const POLICY_STATUSES = ['Active', 'Pending', 'Expired', 'Renewed', 'Cancelled', 'Draft'];
export const PREMIUM_STATUSES = ['Paid', 'Pending', 'Overdue', 'Not Due'];
export const PAYMENT_METHODS = ['Card', 'Bank Transfer', 'Cash', 'Cheque', 'UPI'];
export const FREQUENCIES = ['Monthly', 'Quarterly', 'Semi-Annual', 'Annual'];
export const ENDORSEMENT_TYPES = ['Coverage Change', 'Add-on', 'Correction', 'Other'];
export const ENDORSEMENT_STATUSES = ['Pending', 'Approved', 'Rejected'];
export const CANCELLATION_REASONS = [
  'Customer request',
  'Duplicate policy',
  'Non-payment',
  'Replaced by another policy',
  'Fraud or misrepresentation',
  'Other'
];

export const STATUS_TONE = {
  Active: 'success',
  Renewed: 'success',
  Pending: 'warning',
  Draft: 'neutral',
  Expired: 'danger',
  Cancelled: 'danger'
};

export const PREMIUM_TONE = {
  Paid: 'success',
  'Not Due': 'info',
  Pending: 'warning',
  Overdue: 'danger'
};

export const ENDORSEMENT_TONE = {
  Approved: 'success',
  Pending: 'warning',
  Rejected: 'danger'
};

export const TYPE_ICON = {
  Life: 'heart',
  Health: 'activity',
  Auto: 'car',
  Home: 'home',
  Travel: 'plane',
  Business: 'briefcase'
};

// A policy is "in force" when it is currently providing cover.
export const IN_FORCE_STATUSES = ['Active', 'Renewed'];

export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: 'grid', description: 'Overview and analytics' },
  { path: '/policies', label: 'Policies', icon: 'file', description: 'Policy register' },
  { path: '/endorsements', label: 'Endorsements', icon: 'edit', description: 'Coverage changes' },
  { path: '/renewals', label: 'Renewals', icon: 'refresh', description: 'Upcoming expirations' },
  { path: '/cancellations', label: 'Cancellations', icon: 'x-circle', description: 'Cancelled policies' },
  { path: '/premiums', label: 'Premiums', icon: 'wallet', description: 'Payments and billing' },
  { path: '/reports', label: 'Reports', icon: 'chart', description: 'Exports and printing' },
  { path: '/appearance', label: 'Appearance', icon: 'sun', description: 'Theme and preferences' }
];
