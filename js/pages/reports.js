// Three working reports with CSV download and print/PDF-ready output. Every
// row is derived from stored records at the moment the report is opened.

import { listPolicies } from '../store.js';
import { pageHeader, icon, emptyState, toast, bindActions, badge } from '../ui.js';
import { IN_FORCE_STATUSES, PREMIUM_TONE } from '../constants.js';
import {
  escapeHtml, fmtMoney, fmtDate, daysBetween, todayISO, sum, sortBy, downloadCSV
} from '../utils.js';

const TABS = [
  { id: 'register', label: 'Policy register', description: 'Every policy in the system' },
  { id: 'renewal', label: 'Renewal report', description: 'Upcoming and completed renewals' },
  { id: 'premium', label: 'Premium report', description: 'Billing status per policy' }
];

let activeTab = 'register';

function reportTable(columns, rows) {
  if (!rows.length) return emptyState({ title: 'Nothing to report', message: 'There are no records for this report yet.', iconName: 'chart' });
  return `<div class="table-scroll"><table class="data-table report-table">
    <thead><tr>${columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${columns.map((column, index) => `<td data-label="${escapeHtml(column)}">${index === 0 ? `<strong>${escapeHtml(row[column])}</strong>` : escapeHtml(row[column])}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function buildReport(tab) {
  const policies = listPolicies();
  const today = todayISO();

  if (tab === 'renewal') {
    const columns = ['Policy Number', 'Holder', 'Type', 'Record', 'Date', 'End Date', 'Premium', 'Note'];
    const completed = policies.flatMap((policy) => (policy.renewals || []).map((renewal) => ({
      'Policy Number': policy.number, Holder: policy.holder.name, Type: policy.type,
      Record: 'Renewed', Date: renewal.renewedOn, 'End Date': renewal.endDate,
      Premium: fmtMoney(renewal.premium), Note: renewal.note || ''
    })));
    const upcoming = policies.filter((policy) => {
      const days = daysBetween(today, policy.dates.endDate);
      return IN_FORCE_STATUSES.includes(policy.status) && days >= 0 && days <= 120;
    }).map((policy) => ({
      'Policy Number': policy.number, Holder: policy.holder.name, Type: policy.type,
      Record: 'Upcoming', Date: policy.dates.endDate, 'End Date': policy.dates.endDate,
      Premium: fmtMoney(policy.premium.amount),
      Note: `Expires in ${daysBetween(today, policy.dates.endDate)} days`
    }));
    return {
      title: 'Renewal report',
      summary: `${upcoming.length} upcoming · ${completed.length} completed renewals`,
      columns,
      rows: sortBy([...upcoming, ...completed], (row) => row.Date, 'desc'),
      filename: 'policypro-renewal-report.csv'
    };
  }

  if (tab === 'premium') {
    const columns = ['Policy Number', 'Holder', 'Premium', 'Frequency', 'Payment Status', 'Due Date', 'Paid to Date', 'Last Payment'];
    const rows = sortBy(policies.map((policy) => {
      const history = policy.premium.paymentHistory || [];
      const lastPaid = sortBy(history.filter((p) => p.status === 'Paid'), (p) => p.date, 'desc')[0];
      return {
        'Policy Number': policy.number, Holder: policy.holder.name,
        Premium: fmtMoney(policy.premium.amount), Frequency: policy.premium.frequency,
        'Payment Status': policy.premium.status, 'Due Date': policy.premium.dueDate,
        'Paid to Date': fmtMoney(sum(history, (p) => p.status === 'Paid' ? p.amount : 0)),
        'Last Payment': lastPaid ? lastPaid.date : '—'
      };
    }), (row) => row['Policy Number']);
    return {
      title: 'Premium report',
      summary: `${policies.length} policies · ${fmtMoney(sum(policies, (p) => p.premium.amount))} annualised premium`,
      columns, rows, filename: 'policypro-premium-report.csv'
    };
  }

  const columns = ['Policy Number', 'Holder', 'Email', 'Type', 'Status', 'Sum Assured', 'Premium', 'Premium Status', 'Issue Date', 'Start Date', 'End Date'];
  const rows = sortBy(policies.map((policy) => ({
    'Policy Number': policy.number, Holder: policy.holder.name, Email: policy.holder.email,
    Type: policy.type, Status: policy.status, 'Sum Assured': fmtMoney(policy.coverage.sumAssured),
    Premium: fmtMoney(policy.premium.amount), 'Premium Status': policy.premium.status,
    'Issue Date': policy.dates.issueDate, 'Start Date': policy.dates.startDate, 'End Date': policy.dates.endDate
  })), (row) => row['Policy Number']);
  return {
    title: 'Policy register',
    summary: `${rows.length} policies across ${new Set(rows.map((row) => row.Type)).size} product lines`,
    columns, rows, filename: 'policypro-policy-register.csv'
  };
}

function reportHTML() {
  const report = buildReport(activeTab);
  const transactions = listPolicies().flatMap((policy) =>
    (policy.premium.paymentHistory || []).map((payment) => ({ policy, payment }))
  );
  return `<div class="report-content">
    <div class="print-only print-report-head"><strong>PolicyPro</strong><span>${escapeHtml(report.title)}</span></div>
    <div class="report-summary">
      <div><span class="report-kicker">Selected report</span><h2>${escapeHtml(report.title)}</h2><p>${escapeHtml(report.summary)}</p></div>
      <div class="report-actions">
        <button type="button" class="btn btn--secondary" data-action="print">${icon('printer', 16)} Print / Save PDF</button>
        <button type="button" class="btn btn--primary" data-action="export">${icon('download', 16)} Export CSV</button>
      </div>
    </div>
    <div class="card table-card">${reportTable(report.columns, report.rows)}</div>
    ${activeTab === 'premium' && transactions.length ? `<div class="card table-card">
      <div class="card-head"><div><h2>Transaction detail</h2><p class="card-subtitle">Included for reference; CSV export covers the summary above</p></div></div>
      <div class="table-scroll"><table class="data-table">
        <thead><tr><th>Date</th><th>Policy</th><th>Holder</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>${sortBy(transactions, (item) => item.payment.date, 'desc').map(({ policy, payment }) => `<tr>
          <td data-label="Date">${escapeHtml(fmtDate(payment.date))}</td>
          <td data-label="Policy">${escapeHtml(policy.number)}</td>
          <td data-label="Holder">${escapeHtml(policy.holder.name)}</td>
          <td data-label="Method">${escapeHtml(payment.method)}</td>
          <td data-label="Amount">${escapeHtml(fmtMoney(payment.amount, true))}</td>
          <td data-label="Status">${badge(payment.status, PREMIUM_TONE[payment.status] || 'neutral')}</td>
        </tr>`).join('')}</tbody></table></div>
    </div>` : ''}
    <p class="report-footnote">Generated from locally stored demonstration data. Amounts are in USD. Payments and renewals are simulated.</p>
  </div>`;
}

export function render() {
  return `${pageHeader({
    eyebrow: 'Reporting',
    title: 'Reports',
    subtitle: 'Review, export and print the records in your workspace.',
    actions: `<button type="button" class="btn btn--secondary" data-action="print">${icon('printer', 16)} Print</button>`
  })}
  <div class="tabs" role="tablist" aria-label="Report types">
    ${TABS.map((tab) => `<button type="button" role="tab" aria-selected="${tab.id === activeTab}" class="tab ${tab.id === activeTab ? 'is-active' : ''}" data-action="tab" data-tab="${tab.id}">
      <strong>${escapeHtml(tab.label)}</strong><span>${escapeHtml(tab.description)}</span>
    </button>`).join('')}
  </div>
  <div id="report-content">${reportHTML()}</div>`;
}

export function mount(root) {
  bindActions(root, {
    tab: (trigger) => {
      activeTab = trigger.dataset.tab;
      root.querySelectorAll('[role="tab"]').forEach((tab) => {
        const isActive = tab.dataset.tab === activeTab;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
      });
      root.querySelector('#report-content').innerHTML = reportHTML();
    },
    export: () => {
      const report = buildReport(activeTab);
      const exported = downloadCSV(report.filename, report.rows);
      toast(exported ? `${report.filename} downloaded` : 'There is no data to export', exported ? 'success' : 'info');
    },
    print: () => window.print()
  });
}
