// Admin operations against the API: dashboard figures, access logs, the
// patient overview / record, print jobs and employee (HR) records.
// Each function returns the camelCase shape the admin pages use.
import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import { formatDate, formatTime } from '../utils/date';

const num = v => Number(v || 0);
const str = v => (v === null || v === undefined ? '' : String(v));

/** Loads every page of a paginated list (limit 100) and returns `{ rows, data }` of the first page. */
async function fetchAll(url, key, params = {}) {
  const first = unwrap(await apiClient.get(url, { params: { ...params, page: 1, limit: 100 } }));
  let rows = first[key] || [];
  const pages = Math.min(first.pagination?.totalPages || 1, 50);
  for (let page = 2; page <= pages; page += 1) {
    const next = unwrap(await apiClient.get(url, { params: { ...params, page, limit: 100 } }));
    rows = rows.concat(next[key] || []);
  }
  return { rows, data: first };
}

// --- Access logs ----------------------------------------------------------

const logFromApi = row => ({
  id: String(row.log_id),
  type: row.log_type,
  label: row.label,
  at: row.created_at,
  by: row.user_name || 'System',
});

export async function listAccessLogs({ limit = 100, type } = {}) {
  const data = unwrap(await apiClient.get('/admin/access-logs', { params: { limit, type } }));
  return (data.logs || []).map(logFromApi);
}

// --- Dashboard ------------------------------------------------------------

export async function getAdminOpsDashboard() {
  const d = unwrap(await apiClient.get('/admin/dashboard'));
  return {
    todayAppointments: d.today_appointments ?? 0,
    todayCollectionUpi: num(d.today_collection_upi),
    todayCollectionCash: num(d.today_collection_cash),
    duesPendingTotal: num(d.dues_pending_total),
    duesPendingCount: d.dues_pending_count ?? 0,
    maintenanceDueThisWeek: d.maintenance_due_this_week ?? 0,
    assetCount: d.asset_count ?? 0,
    employeeCount: d.employee_count ?? 0,
    monthExpenses: num(d.month_expenses),
    recentAccessLogs: (d.recent_access_logs || []).map(logFromApi),
  };
}

// --- Patients overview / record ---------------------------------------------

const overviewFromApi = row => ({
  id: String(row.patient_id),
  name: row.full_name || '',
  code: row.patient_code || '',
  phone: str(row.phone),
  activeTreatment: !!row.active_treatment,
  treatmentLabel: row.active_treatment || '—',
  dues: num(row.dues),
  lastVisit: row.last_visit || '',
  status: row.is_active === false ? 'inactive' : 'active',
});

export async function listPatientOverview() {
  const { rows, data } = await fetchAll('/admin/patients/overview', 'patients');
  const s = data.stats || {};
  return {
    stats: {
      total: s.total ?? rows.length,
      active: s.active ?? 0,
      activeTreatments: s.active_treatments ?? 0,
      withDues: s.with_dues ?? 0,
      duesTotal: num(s.dues_total),
    },
    patients: rows.map(overviewFromApi),
  };
}

const emergency = r => [r.emergency_contact_name, r.emergency_contact_phone].filter(Boolean).join(' · ');

export async function getPatientAdminRecord(patientId) {
  const r = unwrap(await apiClient.get(`/admin/patients/${patientId}/record`));
  return {
    ...overviewFromApi(r),
    email: r.email || '',
    dob: r.date_of_birth ? formatDate(r.date_of_birth) : '',
    gender: r.gender || '',
    bloodGroup: r.blood_group || '',
    address: r.address || '',
    emergencyContact: emergency(r),
    assignedDoctor: r.assigned_doctor || '',
    activeTreatment: r.active_treatment || '',
    lastVisit: r.last_visit ? formatDate(r.last_visit) : '',
    recentAppointments: (r.recent_appointments || []).map(a => ({
      id: String(a.appointment_id),
      date: formatDate(a.appointment_date),
      time: a.start_time ? formatTime(String(a.start_time).slice(0, 5)) : '',
      status: a.status,
      doctorName: a.doctor_name || '',
      reason: a.appointment_reason || '',
    })),
    prescriptions: (r.prescriptions || []).map(p => ({
      id: String(p.prescription_id),
      date: formatDate(p.prescribed_date),
      summary: p.summary || '—',
      doctorName: p.doctor_name || '',
      version: p.version || 1,
    })),
    charges: (r.charges || []).map(c => ({
      id: String(c.charge_id),
      treatment: c.treatment,
      amount: num(c.amount),
      status: c.status,
      createdAt: c.created_at,
    })),
  };
}

// --- Print jobs -------------------------------------------------------------

export async function listPrintDocumentTypes() {
  const data = unwrap(await apiClient.get('/print-jobs/document-types'));
  return data.document_types || [];
}

const jobFromApi = row => ({
  id: String(row.print_job_id),
  documentType: row.document_type,
  label: row.document_label || row.document_type,
  entityLabel: row.bill_no ? `${row.entity_label || ''} · ${row.bill_no}`.replace(/^ · /, '') : row.entity_label || '',
  printedBy: row.printed_by_name || '—',
  printedAt: row.printed_at,
  reprint: !!row.reprint,
  copyNo: row.copy_no || 1,
  billNo: row.bill_no || '',
});

export async function listPrintJobs() {
  const { rows } = await fetchAll('/print-jobs', 'print_jobs');
  return rows.map(jobFromApi);
}

export async function createPrintJob({ documentType, entityLabel, reprint = false }) {
  const body = { document_type: documentType, entity_label: entityLabel, reprint: !!reprint };
  return jobFromApi(unwrap(await apiClient.post('/print-jobs', body)));
}

// --- Employees ----------------------------------------------------------------

const employeeFromApi = row => ({
  id: String(row.employee_id),
  name: row.full_name || '',
  dob: row.date_of_birth || '',
  gender: row.gender || '',
  contact: str(row.contact),
  category: row.category,
  salary: row.salary === null || row.salary === undefined ? null : num(row.salary),
  stipend: row.stipend === null || row.stipend === undefined ? null : num(row.stipend),
  shift: row.shift || '',
  joinedOn: row.joined_on || '',
  status: row.status,
  roleLabel: row.role_label || '',
});

export async function listEmployees() {
  const { rows, data } = await fetchAll('/employees', 'employees');
  const s = data.stats || {};
  return {
    employees: rows.map(employeeFromApi),
    stats: { total: s.total ?? rows.length, employee: s.employee ?? 0, intern: s.intern ?? 0, temp: s.temp ?? 0 },
  };
}

export async function getEmployee(employeeId) {
  return employeeFromApi(unwrap(await apiClient.get(`/employees/${employeeId}`)));
}

const blankToNull = v => (v === '' || v === undefined ? null : v);

/** Form values (name, contact, category, roleLabel, shift, salary, dob, gender, joinedOn) -> POST body. */
export async function createEmployee(form) {
  const category = form.category || 'Employee';
  const pay = form.salary === '' || form.salary === undefined ? null : Number(form.salary);
  const body = {
    full_name: String(form.name || '').trim(),
    category,
    contact: blankToNull(String(form.contact || '').trim()),
    role_label: blankToNull(String(form.roleLabel || '').trim()),
    shift: blankToNull(form.shift),
    date_of_birth: blankToNull(form.dob),
    gender: blankToNull(form.gender),
    ...(category === 'Intern' ? { stipend: pay } : { salary: pay }),
  };
  if (form.joinedOn) body.joined_on = form.joinedOn;
  return employeeFromApi(unwrap(await apiClient.post('/employees', body)));
}

/** Partial update, e.g. { status: 'Inactive' }. Keys use the same names as createEmployee. */
export async function updateEmployee(employeeId, changes) {
  const map = { name: 'full_name', roleLabel: 'role_label', dob: 'date_of_birth', joinedOn: 'joined_on' };
  const body = Object.fromEntries(Object.entries(changes).map(([k, v]) => [map[k] || k, blankToNull(v)]));
  return employeeFromApi(unwrap(await apiClient.put(`/employees/${employeeId}`, body)));
}
