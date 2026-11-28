// Realistic fictional records used on first run. All dates are generated
// relative to the current day so renewal scenarios stay meaningful over time.
// Nothing here represents a real person, policy or transaction.

import { uid, todayISO, addDaysISO } from './utils.js';

const today = todayISO();

function act(offset, text, kind = 'info') {
  return { id: uid('act'), date: addDaysISO(today, offset), text, kind };
}

function payment(offset, amount, method, status, note = '') {
  return { id: uid('pay'), date: addDaysISO(today, offset), amount, method, status, note };
}

function makePolicy(config) {
  const issueDate = addDaysISO(today, config.issueOffset ?? -90);
  const startDate = addDaysISO(today, config.startOffset ?? -30);
  const endDate = config.endDate ?? addDaysISO(today, config.endOffset ?? 335);
  return {
    id: config.id ?? uid('pol'),
    number: config.number,
    type: config.type,
    status: config.status,
    holder: {
      name: config.holder,
      email: config.email,
      phone: config.phone,
      address: config.address
    },
    coverage: {
      sumAssured: config.sumAssured,
      deductible: config.deductible ?? 0,
      description: config.description,
      addons: config.addons ?? [],
      ...config.coverageOverrides
    },
    premium: {
      amount: config.amount,
      frequency: config.frequency ?? 'Annual',
      status: config.premiumStatus,
      dueDate: addDaysISO(today, config.dueOffset ?? 0),
      paymentHistory: config.payments ?? []
    },
    dates: { issueDate, startDate, endDate },
    terms: {
      termMonths: config.termMonths ?? 12,
      notes: config.notes ?? 'Standard terms apply. Cover is subject to the policy schedule.'
    },
    endorsements: config.endorsements ?? [],
    renewals: config.renewals ?? [],
    cancellations: config.cancellations ?? [],
    reminders: config.reminders ?? [],
    activity: config.activity ?? [act(config.issueOffset ?? -90, 'Policy created', 'create')],
    createdAt: issueDate,
    updatedAt: today
  };
}

export function seedPolicies() {
  return [
    makePolicy({
      number: 'PP-2026-0001', type: 'Life', status: 'Active', holder: 'Ananya Sharma',
      email: 'ananya.sharma@example.com', phone: '+1 415 555 0102', address: '24 Maple Street, San Francisco, CA',
      sumAssured: 500000, amount: 1200, premiumStatus: 'Paid', dueOffset: -40,
      description: 'Term life cover with accidental death benefit.', addons: ['Accidental death cover'],
      payments: [payment(-42, 1200, 'Bank Transfer', 'Paid', 'Annual renewal premium')],
      endOffset: 300,
      activity: [act(-2, 'Annual payment confirmed', 'payment'), act(-42, 'Premium payment recorded', 'payment'), act(-90, 'Policy created', 'create')]
    }),
    makePolicy({
      number: 'PP-2026-0002', type: 'Health', status: 'Active', holder: 'Rohan Mehta',
      email: 'rohan.mehta@example.com', phone: '+1 415 555 0118', address: '9 Lakeview Avenue, Oakland, CA',
      sumAssured: 250000, deductible: 500, amount: 840, premiumStatus: 'Paid', dueOffset: -20,
      description: 'Comprehensive family health cover including outpatient care.',
      addons: ['Critical illness rider', 'Maternity cover'],
      payments: [payment(-22, 840, 'Card', 'Paid', 'Annual premium')],
      endOffset: 25,
      endorsements: [{
        id: uid('end'), type: 'Add-on', description: 'Added critical illness rider with a $50,000 benefit.',
        effectiveDate: addDaysISO(today, -55), status: 'Approved', premiumImpact: 120,
        addonName: 'Critical illness rider', applied: true, createdAt: addDaysISO(today, -58)
      }],
      reminders: [{ id: uid('rem'), sentAt: addDaysISO(today, -5), note: 'Simulated renewal reminder' }],
      activity: [act(-55, 'Endorsement approved: critical illness rider', 'endorsement'), act(-22, 'Premium payment recorded', 'payment'), act(-120, 'Policy created', 'create')],
      issueOffset: -120, startOffset: -60
    }),
    makePolicy({
      number: 'PP-2026-0003', type: 'Auto', status: 'Active', holder: 'Priya Nair',
      email: 'priya.nair@example.com', phone: '+1 408 555 0124', address: '77 Cedar Lane, San Jose, CA',
      sumAssured: 75000, deductible: 1000, amount: 640, premiumStatus: 'Pending', dueOffset: 6,
      description: 'Comprehensive motor cover for a 2022 mid-size sedan.',
      payments: [payment(-360, 640, 'Card', 'Paid', 'Previous term')],
      endOffset: 45,
      activity: [act(6, 'Premium due soon', 'reminder'), act(-360, 'Previous term premium paid', 'payment'), act(-330, 'Policy created', 'create')],
      issueOffset: -330, startOffset: -320
    }),
    makePolicy({
      number: 'PP-2026-0004', type: 'Home', status: 'Active', holder: 'Vikram Iyer',
      email: 'vikram.iyer@example.com', phone: '+1 650 555 0137', address: '18 Willow Court, Palo Alto, CA',
      sumAssured: 900000, deductible: 2500, amount: 1120, premiumStatus: 'Paid', dueOffset: -70,
      description: 'Homeowners cover for structure, contents and personal liability.',
      addons: ['Flood cover'],
      payments: [payment(-72, 1120, 'Bank Transfer', 'Paid', 'Annual premium')],
      endOffset: 180,
      endorsements: [{
        id: uid('end'), type: 'Coverage Change', description: 'Increase sum assured to $900,000 after home renovation.',
        effectiveDate: addDaysISO(today, -80), status: 'Pending', premiumImpact: 140,
        addonName: '', applied: false, createdAt: addDaysISO(today, -84)
      }],
      activity: [act(-72, 'Premium payment recorded', 'payment'), act(-84, 'Endorsement submitted for review', 'endorsement'), act(-200, 'Policy created', 'create')],
      issueOffset: -200, startOffset: -190
    }),
    makePolicy({
      number: 'PP-2026-0005', type: 'Travel', status: 'Pending', holder: 'Sneha Kulkarni',
      email: 'sneha.kulkarni@example.com', phone: '+1 206 555 0145', address: '5 Pine Way, Seattle, WA',
      sumAssured: 100000, amount: 180, premiumStatus: 'Not Due', dueOffset: 9,
      description: 'Single-trip international cover including medical evacuation.',
      payments: [], startOffset: 10, endOffset: 40, issueOffset: -3,
      activity: [act(-3, 'Policy application received', 'create')]
    }),
    makePolicy({
      number: 'PP-2026-0006', type: 'Business', status: 'Active', holder: 'Arjun Desai',
      email: 'arjun.desai@example.com', phone: '+1 312 555 0156', address: '210 Market Street, Chicago, IL',
      sumAssured: 2000000, deductible: 5000, amount: 3600, premiumStatus: 'Paid', dueOffset: -15,
      description: 'Commercial general liability and property cover for a retail business.',
      addons: ['Cyber liability'],
      payments: [payment(-17, 3600, 'Bank Transfer', 'Paid', 'Annual premium')],
      endOffset: 60,
      reminders: [{ id: uid('rem'), sentAt: addDaysISO(today, -12), note: 'Simulated renewal reminder' }],
      activity: [act(-12, 'Renewal reminder simulated', 'reminder'), act(-17, 'Premium payment recorded', 'payment'), act(-305, 'Policy created', 'create')],
      issueOffset: -305, startOffset: -300
    }),
    makePolicy({
      number: 'PP-2026-0007', type: 'Life', status: 'Renewed', holder: 'Kavya Rao',
      email: 'kavya.rao@example.com', phone: '+1 617 555 0163', address: '42 Oak Terrace, Boston, MA',
      sumAssured: 750000, amount: 1500, premiumStatus: 'Paid', dueOffset: -100,
      description: 'Whole life cover with a guaranteed cash value component.',
      payments: [payment(-102, 1500, 'Card', 'Paid', 'Renewal premium')],
      issueOffset: -460, startOffset: -100, endOffset: 265,
      renewals: [{
        id: uid('ren'), renewedOn: addDaysISO(today, -100), startDate: addDaysISO(today, -100),
        endDate: addDaysISO(today, 265), premium: 1500, note: 'Renewed with revised premium'
      }],
      activity: [act(-100, 'Policy renewed for a new term', 'renewal'), act(-102, 'Premium payment recorded', 'payment'), act(-460, 'Policy created', 'create')]
    }),
    makePolicy({
      number: 'PP-2026-0008', type: 'Health', status: 'Expired', holder: 'Nikhil Verma',
      email: 'nikhil.verma@example.com', phone: '+1 512 555 0171', address: '11 Birch Road, Austin, TX',
      sumAssured: 300000, deductible: 1000, amount: 960, premiumStatus: 'Overdue', dueOffset: -20,
      description: 'Individual health cover with network hospital benefits.',
      payments: [payment(-390, 960, 'Cheque', 'Paid', 'Previous term')],
      issueOffset: -390, startOffset: -380, endOffset: -12,
      activity: [act(-12, 'Policy term ended', 'status'), act(-20, 'Premium marked overdue', 'payment'), act(-390, 'Policy created', 'create')]
    }),
    makePolicy({
      number: 'PP-2026-0009', type: 'Auto', status: 'Cancelled', holder: 'Meera Joshi',
      email: 'meera.joshi@example.com', phone: '+1 720 555 0184', address: '63 Hillcrest Drive, Denver, CO',
      sumAssured: 60000, deductible: 750, amount: 580, premiumStatus: 'Paid', dueOffset: -60,
      description: 'Third-party and own-damage motor cover for a compact car.',
      payments: [payment(-62, 580, 'UPI', 'Paid', 'Annual premium')],
      issueOffset: -300, startOffset: -290, endOffset: 75,
      cancellations: [{
        id: uid('can'), reason: 'Customer request', effectiveDate: addDaysISO(today, -20),
        note: 'Policyholder sold the vehicle and requested cancellation.', createdAt: addDaysISO(today, -22)
      }],
      activity: [act(-20, 'Policy cancelled — customer request', 'status'), act(-62, 'Premium payment recorded', 'payment'), act(-300, 'Policy created', 'create')]
    }),
    makePolicy({
      number: 'PP-2026-0010', type: 'Home', status: 'Draft', holder: 'Rahul Bansal',
      email: 'rahul.bansal@example.com', phone: '+1 503 555 0192', address: '8 Orchard Place, Portland, OR',
      sumAssured: 650000, deductible: 2000, amount: 980, premiumStatus: 'Not Due', dueOffset: 35,
      description: 'Draft application for renters and contents cover.',
      payments: [], startOffset: 30, endOffset: 395, issueOffset: -1,
      activity: [act(-1, 'Draft policy saved', 'create')]
    }),
    makePolicy({
      number: 'PP-2026-0011', type: 'Travel', status: 'Active', holder: 'Isha Kapoor',
      email: 'isha.kapoor@example.com', phone: '+1 305 555 0201', address: '30 Bay Avenue, Miami, FL',
      sumAssured: 150000, amount: 220, premiumStatus: 'Paid', dueOffset: -35,
      description: 'Annual multi-trip travel cover with trip cancellation protection.',
      addons: ['Trip cancellation'],
      payments: [payment(-37, 220, 'Card', 'Paid', 'Annual premium')],
      endOffset: 18,
      activity: [act(-37, 'Premium payment recorded', 'payment'), act(-350, 'Policy created', 'create')],
      issueOffset: -350, startOffset: -345
    }),
    makePolicy({
      number: 'PP-2026-0012', type: 'Business', status: 'Pending', holder: 'Dev Patel',
      email: 'dev.patel@example.com', phone: '+1 206 555 0215', address: '145 Harbor Way, Seattle, WA',
      sumAssured: 1500000, deductible: 10000, amount: 2900, premiumStatus: 'Pending', dueOffset: 4,
      description: 'Professional indemnity cover for a consulting practice.',
      payments: [], endOffset: 300, issueOffset: -6, startOffset: 14,
      activity: [act(-6, 'Policy application received', 'create'), act(4, 'Premium invoice due', 'reminder')]
    })
  ];
}

// Demo credentials are intentionally stored in plain text. The README explains
// that this is a UI demonstration and must never be used for real accounts.
export function seedUsers() {
  return [{
    id: 'usr_demo',
    name: 'Avery Morgan',
    email: 'admin@policypro.demo',
    password: 'Demo1234',
    role: 'Policy Administrator',
    createdAt: today
  }];
}
