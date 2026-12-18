/** Local mock data for Admin Phase 1 UI. No API. */

export const adminDashboardOps = {
  todayAppointments: 12,
  todayCollectionUpi: 18500,
  todayCollectionCash: 6200,
  duesPendingTotal: 47800,
  duesPendingCount: 9,
  staffPresent: null, // Phase 3
  maintenanceDueThisWeek: null, // Phase 2
};

export const mockPaymentsToday = [
  {
    id: 'pay-1',
    patientId: 'p1',
    patientName: 'Ananya Rao',
    amount: 1200,
    mode: 'UPI',
    ref: 'APT-2401',
    collectedAt: '2026-12-15T09:20:00',
    note: 'Session fee',
  },
  {
    id: 'pay-2',
    patientId: 'p2',
    patientName: 'Karthik Menon',
    amount: 2500,
    mode: 'Cash',
    ref: 'INV-118',
    collectedAt: '2026-12-15T10:05:00',
    note: 'Package installment',
  },
  {
    id: 'pay-3',
    patientId: 'p3',
    patientName: 'Meera Iyer',
    amount: 800,
    mode: 'UPI',
    ref: 'APT-2408',
    collectedAt: '2026-12-15T11:40:00',
    note: 'Follow-up',
  },
  {
    id: 'pay-4',
    patientId: 'p4',
    patientName: 'Rahul Das',
    amount: 3500,
    mode: 'UPI',
    ref: 'INV-119',
    collectedAt: '2026-12-15T13:15:00',
    note: 'Assessment + tape',
  },
];

export const mockDues = [
  { id: 'due-1', patientId: 'p5', patientName: 'Sneha Patel', patientCode: 'PT-2026-000012', amount: 4500, lastVisit: '2026-12-10', note: '10-session package' },
  { id: 'due-2', patientId: 'p6', patientName: 'Vikram Shah', patientCode: 'PT-2026-000028', amount: 1200, lastVisit: '2026-12-12', note: 'Missed payment' },
  { id: 'due-3', patientId: 'p7', patientName: 'Priya Nair', patientCode: 'PT-2026-000033', amount: 8800, lastVisit: '2026-11-28', note: 'Ortho package' },
  { id: 'due-4', patientId: 'p8', patientName: 'Arjun Reddy', patientCode: 'PT-2026-000041', amount: 600, lastVisit: '2026-12-14', note: 'Balance on invoice' },
];

export const mockRefunds = [
  {
    id: 'ref-1',
    paymentId: 'pay-old-1',
    patientName: 'Neha Gupta',
    amount: 500,
    reason: 'Session cancelled by clinic',
    recordedAt: '2026-12-14T16:00:00',
    recordedBy: 'Clinic Admin',
  },
  {
    id: 'ref-2',
    paymentId: 'pay-old-2',
    patientName: 'Imran Ali',
    amount: 1200,
    reason: 'Duplicate UPI payment',
    recordedAt: '2026-12-11T12:30:00',
    recordedBy: 'Clinic Admin',
  },
];

export const mockCashClosing = {
  date: '2026-12-15',
  openingCash: 5000,
  cashCollected: 6200,
  expectedCash: 11200,
  countedCash: null,
  upiTotal: 18500,
  closed: false,
  notes: '',
};

export const mockPatientSummaries = [
  {
    id: 'p1',
    name: 'Ananya Rao',
    code: 'PT-2026-000007',
    phone: '9876501001',
    activeTreatment: true,
    treatmentLabel: 'Knee rehab — 6/12 sessions',
    dues: 0,
    lastVisit: '2026-12-15',
    status: 'active',
  },
  {
    id: 'p5',
    name: 'Sneha Patel',
    code: 'PT-2026-000012',
    phone: '9876501005',
    activeTreatment: true,
    treatmentLabel: 'Shoulder mobility — 3/10',
    dues: 4500,
    lastVisit: '2026-12-10',
    status: 'active',
  },
  {
    id: 'p6',
    name: 'Vikram Shah',
    code: 'PT-2026-000028',
    phone: '9876501006',
    activeTreatment: false,
    treatmentLabel: '—',
    dues: 1200,
    lastVisit: '2026-12-12',
    status: 'active',
  },
  {
    id: 'p7',
    name: 'Priya Nair',
    code: 'PT-2026-000033',
    phone: '9876501007',
    activeTreatment: true,
    treatmentLabel: 'Post-op ACL — 8/16',
    dues: 8800,
    lastVisit: '2026-11-28',
    status: 'active',
  },
  {
    id: 'p9',
    name: 'Closed Demo',
    code: 'PT-2025-000099',
    phone: '9876501099',
    activeTreatment: false,
    treatmentLabel: '—',
    dues: 0,
    lastVisit: '2025-08-01',
    status: 'inactive',
  },
];

export const mockPatientRecords = {
  p1: {
    id: 'p1',
    name: 'Ananya Rao',
    code: 'PT-2026-000007',
    phone: '9876501001',
    email: 'ananya.rao@example.com',
    dob: '1994-05-12',
    gender: 'Female',
    bloodGroup: 'B+',
    address: 'Indiranagar, Bengaluru',
    emergencyContact: 'Ravi Rao · 9876501090',
    assignedDoctor: 'Dr. Arun Kumar',
    activeTreatment: 'Knee rehab — 6/12 sessions',
    dues: 0,
    recentAppointments: [
      { id: 'a1', date: '2026-12-15', time: '09:00', status: 'Completed' },
      { id: 'a2', date: '2026-12-08', time: '10:30', status: 'Completed' },
    ],
    prescriptions: [{ id: 'rx1', date: '2026-12-08', summary: 'Ice + isometric quads' }],
  },
  p5: {
    id: 'p5',
    name: 'Sneha Patel',
    code: 'PT-2026-000012',
    phone: '9876501005',
    email: 'sneha.patel@example.com',
    dob: '1988-11-02',
    gender: 'Female',
    bloodGroup: 'O+',
    address: 'HSR Layout, Bengaluru',
    emergencyContact: 'Amit Patel · 9876501088',
    assignedDoctor: 'Dr. Arun Kumar',
    activeTreatment: 'Shoulder mobility — 3/10',
    dues: 4500,
    recentAppointments: [{ id: 'a3', date: '2026-12-10', time: '16:00', status: 'Completed' }],
    prescriptions: [],
  },
};

export const mockPrintTemplate = {
  clinicName: 'PhysioCare Clinic',
  tagline: 'Move better. Heal faster.',
  address: '12, 4th Cross, Indiranagar, Bengaluru 560038',
  phone: '+91 80 4567 8900',
  email: 'care@physiocare.in',
  registration: 'KA-PHYSIO-2018-044',
  gstin: '29ABCDE1234F1Z5',
  footerNote: 'This document is computer generated.',
};

export const mockPrintJobs = [
  {
    id: 'pj-1',
    documentType: 'prescription',
    label: 'Prescription',
    entityLabel: 'Ananya Rao · RX-2408',
    printedBy: 'Clinic Admin',
    printedAt: '2026-12-15T09:35:00',
    reprint: false,
  },
  {
    id: 'pj-2',
    documentType: 'invoice',
    label: 'Invoice',
    entityLabel: 'Karthik Menon · INV-118',
    printedBy: 'Clinic Admin',
    printedAt: '2026-12-15T10:10:00',
    reprint: false,
  },
  {
    id: 'pj-3',
    documentType: 'treatment_plan',
    label: 'Treatment plan',
    entityLabel: 'Priya Nair · TP-33',
    printedBy: 'Clinic Admin',
    printedAt: '2026-12-14T17:20:00',
    reprint: true,
  },
];

export const PRINT_DOCUMENT_TYPES = [
  { id: 'prescription', label: 'Prescription', description: 'Rx pad with clinic header' },
  { id: 'treatment_plan', label: 'Treatment plan', description: 'Goals, sessions, exercises' },
  { id: 'discharge_summary', label: 'Discharge summary', description: 'Outcome and advice' },
  { id: 'invoice', label: 'Invoice', description: 'Fees and payments' },
  { id: 'payslip', label: 'Payslip', description: 'Employee payslip (Phase 3)' },
];

export const mockIncomeReport = [
  { month: 'Jul', income: 210000, expenses: 0 },
  { month: 'Aug', income: 198000, expenses: 0 },
  { month: 'Sep', income: 245000, expenses: 0 },
  { month: 'Oct', income: 232000, expenses: 0 },
  { month: 'Nov', income: 268000, expenses: 0 },
  { month: 'Dec', income: 142000, expenses: 0 },
];

export const mockAccessLogs = [
  { id: 'log-1', type: 'patient', label: 'Opened patient Ananya Rao', at: '2026-12-15T09:32:00', by: 'Clinic Admin' },
  { id: 'log-2', type: 'payment', label: 'Viewed today’s payments', at: '2026-12-15T09:18:00', by: 'Clinic Admin' },
  { id: 'log-3', type: 'patient', label: 'Opened patient Sneha Patel', at: '2026-12-14T18:01:00', by: 'Clinic Admin' },
];

export const mockEmployees = [
  {
    id: 'emp-1',
    name: 'Lakshmi Devi',
    dob: '1992-03-14',
    gender: 'Female',
    contact: '9876511001',
    category: 'Employee',
    salary: 28000,
    stipend: null,
    shift: 'Morning',
    joinedOn: '2023-06-01',
    status: 'Active',
    roleLabel: 'Front desk',
  },
  {
    id: 'emp-2',
    name: 'Suresh Kumar',
    dob: '1989-11-22',
    gender: 'Male',
    contact: '9876511002',
    category: 'Employee',
    salary: 32000,
    stipend: null,
    shift: 'Evening',
    joinedOn: '2022-01-15',
    status: 'Active',
    roleLabel: 'Therapy aide',
  },
  {
    id: 'emp-3',
    name: 'Anjali Menon',
    dob: '2001-07-08',
    gender: 'Female',
    contact: '9876511003',
    category: 'Intern',
    salary: null,
    stipend: 8000,
    shift: 'Morning',
    joinedOn: '2026-09-01',
    status: 'Active',
    roleLabel: 'Physio intern',
  },
  {
    id: 'emp-4',
    name: 'Ravi Prasad',
    dob: '1995-01-30',
    gender: 'Male',
    contact: '9876511004',
    category: 'Temp',
    salary: 18000,
    stipend: null,
    shift: 'Night',
    joinedOn: '2026-11-01',
    status: 'Active',
    roleLabel: 'Housekeeping',
  },
];
