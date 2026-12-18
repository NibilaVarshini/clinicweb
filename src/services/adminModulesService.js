/**
 * Admin Phase 1 — local UI service (mock only, no API) for the modules the
 * backend does not cover yet. Mutates in-memory copies so screens feel
 * interactive. Assets and expenses use assetService / expenseService.
 */
import assetService from './assetService';
import expenseService from './expenseService';
import {
  adminDashboardOps,
  mockPaymentsToday,
  mockDues,
  mockRefunds,
  mockCashClosing,
  mockPatientSummaries,
  mockPatientRecords,
  mockPrintTemplate,
  mockPrintJobs,
  PRINT_DOCUMENT_TYPES,
  mockIncomeReport,
  mockAccessLogs,
  mockEmployees,
} from '../mockData/adminModules';

const delay = (ms = 280) => new Promise(r => setTimeout(r, ms));

let payments = [...mockPaymentsToday];
let dues = [...mockDues];
let refunds = [...mockRefunds];
let cashClosing = { ...mockCashClosing };
let printTemplate = { ...mockPrintTemplate };
let printJobs = [...mockPrintJobs];
let accessLogs = [...mockAccessLogs];
let patientSummaries = [...mockPatientSummaries];
let employees = [...mockEmployees];

const rupees = n => Number(n) || 0;

function todayTotals() {
  const upi = payments.filter(p => p.mode === 'UPI').reduce((s, p) => s + rupees(p.amount), 0);
  const cash = payments.filter(p => p.mode === 'Cash').reduce((s, p) => s + rupees(p.amount), 0);
  return { upi, cash, total: upi + cash };
}

/** Stats only (limit 1); a failed call shows zeros instead of breaking the dashboard. */
const statsOrEmpty = promise => promise.then(r => r.stats).catch(() => ({}));

export async function getAdminOpsDashboard() {
  const [assetStats, expenseStats] = await Promise.all([
    statsOrEmpty(assetService.list({ limit: 1 })),
    statsOrEmpty(expenseService.list({ limit: 1 })),
  ]);
  const { upi, cash } = todayTotals();
  return {
    ...adminDashboardOps,
    todayCollectionUpi: upi,
    todayCollectionCash: cash,
    duesPendingTotal: dues.reduce((s, d) => s + rupees(d.amount), 0),
    duesPendingCount: dues.length,
    maintenanceDueThisWeek: assetStats.maintenanceDueThisWeek || 0,
    assetCount: assetStats.total || 0,
    employeeCount: employees.length,
    monthExpenses: expenseStats.monthTotal || 0,
    recentAccessLogs: accessLogs.slice(0, 5),
  };
}

export async function listTodayPayments() {
  await delay();
  const totals = todayTotals();
  return { payments: [...payments].sort((a, b) => b.collectedAt.localeCompare(a.collectedAt)), totals };
}

export async function recordPayment({ patientName, amount, mode, ref, note }) {
  await delay();
  const row = {
    id: `pay-${Date.now()}`,
    patientId: `p-new-${Date.now()}`,
    patientName: patientName || 'Walk-in',
    amount: rupees(amount),
    mode: mode === 'Cash' ? 'Cash' : 'UPI',
    ref: ref || '—',
    collectedAt: new Date().toISOString(),
    note: note || '',
  };
  payments = [row, ...payments];
  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'payment',
      label: `Recorded ${row.mode} payment ₹${row.amount} · ${row.patientName}`,
      at: row.collectedAt,
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];
  return row;
}

export async function listDues() {
  await delay();
  return [...dues];
}

export async function listRefunds() {
  await delay();
  return [...refunds];
}

export async function recordRefund({ patientName, amount, reason, paymentId }) {
  await delay();
  const row = {
    id: `ref-${Date.now()}`,
    paymentId: paymentId || null,
    patientName: patientName || 'Unknown',
    amount: rupees(amount),
    reason: reason || 'Refund',
    recordedAt: new Date().toISOString(),
    recordedBy: 'Clinic Admin',
  };
  refunds = [row, ...refunds];
  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'payment',
      label: `Refund ₹${row.amount} · ${row.patientName}`,
      at: row.recordedAt,
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];
  return row;
}

export async function getCashClosing() {
  await delay();
  const { cash, upi } = todayTotals();
  return {
    ...cashClosing,
    cashCollected: cash,
    upiTotal: upi,
    expectedCash: rupees(cashClosing.openingCash) + cash,
  };
}

export async function submitCashClosing({ countedCash, notes }) {
  await delay();
  const current = await getCashClosing();
  cashClosing = {
    ...current,
    countedCash: rupees(countedCash),
    notes: notes || '',
    closed: true,
    closedAt: new Date().toISOString(),
    closedBy: 'Clinic Admin',
  };
  return { ...cashClosing };
}

export async function listPatientOverview() {
  await delay();
  const activeTreatments = patientSummaries.filter(p => p.activeTreatment).length;
  const withDues = patientSummaries.filter(p => p.dues > 0).length;
  return {
    stats: {
      total: patientSummaries.length,
      active: patientSummaries.filter(p => p.status === 'active').length,
      activeTreatments,
      withDues,
      duesTotal: patientSummaries.reduce((s, p) => s + rupees(p.dues), 0),
    },
    patients: [...patientSummaries],
  };
}

export async function getPatientAdminRecord(patientId) {
  await delay();
  const record =
    mockPatientRecords[patientId] ||
    (() => {
      const summary = patientSummaries.find(p => p.id === patientId);
      if (!summary) return null;
      return {
        id: summary.id,
        name: summary.name,
        code: summary.code,
        phone: summary.phone,
        email: '—',
        dob: '—',
        gender: '—',
        bloodGroup: '—',
        address: '—',
        emergencyContact: '—',
        assignedDoctor: '—',
        activeTreatment: summary.treatmentLabel,
        dues: summary.dues,
        recentAppointments: [],
        prescriptions: [],
      };
    })();

  if (!record) {
    const err = new Error('Patient not found');
    throw err;
  }

  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'patient',
      label: `Opened patient ${record.name}`,
      at: new Date().toISOString(),
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];

  return { ...record };
}

export async function getPrintTemplate() {
  await delay();
  return { ...printTemplate };
}

export async function savePrintTemplate(patch) {
  await delay();
  printTemplate = { ...printTemplate, ...patch };
  return { ...printTemplate };
}

export function listPrintDocumentTypes() {
  return PRINT_DOCUMENT_TYPES;
}

export async function listPrintJobs() {
  await delay();
  return [...printJobs];
}

export async function createPrintJob({ documentType, entityLabel, reprint = false }) {
  await delay();
  const typeMeta = PRINT_DOCUMENT_TYPES.find(t => t.id === documentType);
  const row = {
    id: `pj-${Date.now()}`,
    documentType,
    label: typeMeta?.label || documentType,
    entityLabel: entityLabel || 'Untitled',
    printedBy: 'Clinic Admin',
    printedAt: new Date().toISOString(),
    reprint: !!reprint,
  };
  printJobs = [row, ...printJobs];
  return row;
}

export async function getIncomeReport() {
  await delay();
  return {
    months: [...mockIncomeReport],
    note: 'Expenses, salary totals and equipment usage appear after Phase 2–3.',
  };
}

export async function listAccessLogs() {
  await delay();
  return [...accessLogs];
}

export async function listEmployees() {
  await delay();
  return {
    employees: [...employees],
    stats: {
      total: employees.length,
      employee: employees.filter(e => e.category === 'Employee').length,
      intern: employees.filter(e => e.category === 'Intern').length,
      temp: employees.filter(e => e.category === 'Temp').length,
    },
  };
}

export async function getEmployee(employeeId) {
  await delay();
  const row = employees.find(e => e.id === employeeId);
  if (!row) throw new Error('Employee not found');
  return { ...row };
}

export async function createEmployee(payload) {
  await delay();
  const category = payload.category || 'Employee';
  const row = {
    id: `emp-${Date.now()}`,
    name: payload.name || 'New staff',
    dob: payload.dob || '',
    gender: payload.gender || '',
    contact: payload.contact || '',
    category,
    salary: category === 'Intern' ? null : rupees(payload.salary),
    stipend: category === 'Intern' ? rupees(payload.stipend || payload.salary) : null,
    shift: payload.shift || 'Morning',
    joinedOn: payload.joinedOn || new Date().toISOString().slice(0, 10),
    status: 'Active',
    roleLabel: payload.roleLabel || 'Staff',
  };
  employees = [row, ...employees];
  return row;
}

export async function createDue(payload) {
  await delay();
  const row = {
    id: `due-${Date.now()}`,
    patientId: `p-${Date.now()}`,
    patientName: payload.patientName || 'Patient',
    patientCode: payload.patientCode || 'PT-NEW',
    amount: rupees(payload.amount),
    lastVisit: payload.lastVisit || new Date().toISOString().slice(0, 10),
    note: payload.note || '',
  };
  dues = [row, ...dues];
  return row;
}

export async function addReportIncome({ label, amount }) {
  await delay();
  // Mutate latest month income for demo feedback
  const months = [...mockIncomeReport];
  const last = { ...months[months.length - 1] };
  last.income = rupees(last.income) + rupees(amount);
  months[months.length - 1] = last;
  mockIncomeReport.splice(0, mockIncomeReport.length, ...months);
  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'payment',
      label: `Manual income · ${label || 'Adjustment'} · ₹${rupees(amount)}`,
      at: new Date().toISOString(),
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];
  return last;
}
