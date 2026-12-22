// Treatment plans: a course of sessions, its exercises and the session log
// (GET/POST /treatment-plans, PUT /treatment-plans/:id, POST …/:id/progress).
import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const ENDPOINT = '/treatment-plans';
const blankToNull = v => (v === undefined || (typeof v === 'string' && v.trim() === '') ? null : v);

/** API row -> the plan shape the screens use. */
export const planFromApi = row => ({
  id: String(row.plan_id),
  patientId: String(row.patient_id),
  patientName: row.patient_name || '',
  patientCode: row.patient_code || '',
  doctorId: row.doctor_id == null ? null : String(row.doctor_id),
  doctorName: row.doctor_name || '',
  title: row.title || '',
  startDate: row.start_date || '',
  totalSessions: Number(row.total_sessions || 0),
  completedSessions: Number(row.completed_sessions || 0),
  frequency: row.frequency || '',
  status: row.status || 'active',
  exercises: (row.exercises || []).map((e, i) => ({
    exerciseId: `${row.plan_id}-${i}`,
    name: e.name || '',
    reps: e.reps || '',
    instructions: e.instructions || '',
  })),
  progress: (row.progress || []).map(p => ({
    session: p.session,
    date: p.date || '',
    note: p.note || '',
    painScore: p.pain_score ?? null,
    recordedBy: p.recorded_by_name || '',
  })),
  notes: row.notes || '',
});

const exercisesToApi = list =>
  (list || [])
    .filter(e => String(e.name || '').trim())
    .map(e => ({ name: String(e.name).trim(), reps: blankToNull(e.reps), instructions: blankToNull(e.instructions) }));

/** Form values -> POST / PUT body. Only keys present in `form` are sent. */
function toBody(form) {
  const body = {};
  if (form.patientId !== undefined) body.patient_id = Number(form.patientId);
  if (form.doctorId !== undefined) body.doctor_id = form.doctorId ? Number(form.doctorId) : null;
  if (form.title !== undefined) body.title = String(form.title).trim();
  if (form.startDate) body.start_date = form.startDate;
  if (form.totalSessions !== undefined) body.total_sessions = Number(form.totalSessions);
  if (form.completedSessions !== undefined) body.completed_sessions = Number(form.completedSessions);
  if (form.frequency !== undefined) body.frequency = blankToNull(form.frequency);
  if (form.status !== undefined) body.status = form.status;
  if (form.notes !== undefined) body.notes = blankToNull(form.notes);
  if (form.exercises !== undefined) body.exercises = exercisesToApi(form.exercises);
  return body;
}

const listOf = data => (Array.isArray(data) ? data : data?.treatment_plans || []).map(planFromApi);

const treatmentService = {
  async list(params = {}) {
    return listOf(unwrap(await apiClient.get(ENDPOINT, { params })));
  },

  /** Plans of one patient (staff). */
  async listByPatient(patientId) {
    return this.list({ patient_id: patientId });
  },

  async listByDoctor(doctorId) {
    return this.list({ doctor_id: doctorId });
  },

  /** The signed-in patient's own plans (the server ignores any patient_id). */
  async listMine() {
    return this.list();
  },

  async get(id) {
    return planFromApi(unwrap(await apiClient.get(`${ENDPOINT}/${id}`)));
  },

  async create(form) {
    return planFromApi(unwrap(await apiClient.post(ENDPOINT, toBody(form))));
  },

  async update(id, changes) {
    return planFromApi(unwrap(await apiClient.put(`${ENDPOINT}/${id}`, toBody(changes))));
  },

  /** Logs one session: { date?, note?, painScore? }. The last session completes the plan. */
  async recordProgress(plan, entry = {}) {
    const body = {};
    if (entry.date) body.date = entry.date;
    if (entry.note !== undefined) body.note = blankToNull(entry.note);
    if (entry.painScore !== undefined && entry.painScore !== '') body.pain_score = entry.painScore === null ? null : Number(entry.painScore);
    return planFromApi(unwrap(await apiClient.post(`${ENDPOINT}/${plan.id}/progress`, body)));
  },
};

export default treatmentService;
