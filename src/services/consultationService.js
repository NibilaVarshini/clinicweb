import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import { fromApi as patientFromApi } from './patientService';
import { fromApi as doctorFromApi } from './doctorService';

const ENDPOINT = '/consultations';

/** Server statuses (consultations_status_check). Completed is set only via /complete. */
export const CONSULTATION_STATUS = {
  DRAFT: 'Draft',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

const str = v => (v === null || v === undefined ? '' : String(v));
const isoDate = v => (typeof v === 'string' ? v.slice(0, 10) : '');
const num = v => (v === null || v === undefined || v === '' ? null : Number(v));

/** Trimmed text, or null when blank (the API stores blanks as null). */
const text = v => {
  const t = typeof v === 'string' ? v.trim() : '';
  return t || null;
};

/** Number from a form field, or null when blank. */
const number = v => {
  const t = typeof v === 'string' ? v.trim() : v;
  return t === '' || t === null || t === undefined ? null : Number(t);
};

export const VITAL_KEYS = [
  ['bloodPressure', 'blood_pressure'],
  ['pulseRate', 'pulse_rate'],
  ['temperature', 'temperature'],
  ['weight', 'weight'],
  ['height', 'height'],
  ['painLevel', 'pain_level'],
];

const MOBILITY_KEYS = [
  ['rangeOfMotion', 'range_of_motion'],
  ['gait', 'gait'],
  ['strength', 'strength'],
  ['posture', 'posture'],
  ['specialTests', 'special_tests'],
  ['notes', 'notes'],
];

/** Backend consultation → the shape the screens use. */
export function fromApi(row) {
  if (!row || typeof row !== 'object') return row;
  const v = row.vitals || {};
  const m = row.mobility_assessment || {};
  const vitals = Object.fromEntries(
    VITAL_KEYS.map(([app, api]) => [app, api === 'blood_pressure' ? v[api] || '' : num(v[api])]),
  );
  const mobility = Object.fromEntries(MOBILITY_KEYS.map(([app, api]) => [app, m[api] || '']));
  const rx = row.prescription;
  const prescriptionId = rx?.prescription_id ?? row.prescription_id ?? null;

  return {
    id: str(row.consultation_id ?? row.id),
    appointmentId: str(row.appointment_id ?? row.appointment?.appointment_id),
    patientId: str(row.patient?.patient_id ?? row.patient_id),
    doctorId: str(row.doctor?.doctor_id ?? row.doctor_id),
    patient: row.patient ? patientFromApi(row.patient) : undefined,
    doctor: row.doctor ? doctorFromApi(row.doctor) : undefined,
    status: row.status || CONSULTATION_STATUS.IN_PROGRESS,
    version: row.version || 1,
    date: isoDate(row.consultation_date || row.appointment?.appointment_date),
    chiefComplaint: row.chief_complaint || '',
    symptoms: Array.isArray(row.symptoms) ? row.symptoms : [],
    diagnosis: row.diagnosis || '',
    observations: row.observations || '',
    doctorNotes: row.doctor_notes || '',
    recommendations: row.treatment_recommendations || '',
    vitals,
    mobility,
    prescription: prescriptionId ? { id: str(prescriptionId), itemCount: rx?.item_count ?? null } : null,
    completedAt: row.completed_at || null,
    // Older screens (consultation timeline) read these names.
    chiefComplaints: row.chief_complaint || '',
    painScore: vitals.painLevel,
  };
}

/** Vitals form values ({ bloodPressure: '120/80', pulseRate: '72', … }) → API fields; blanks are left out. */
export function vitalsToApi(values) {
  const vitals = {};
  VITAL_KEYS.forEach(([app, api]) => {
    const value = api === 'blood_pressure' ? text(values?.[app]) : number(values?.[app]);
    if (value !== null) vitals[api] = value;
  });
  return vitals;
}

/** App vitals ({ pulseRate: 72, … }) → form strings, '' for missing values. */
export function vitalsToForm(vitals) {
  const s = v => (v === null || v === undefined ? '' : String(v));
  return Object.fromEntries(VITAL_KEYS.map(([app]) => [app, s(vitals?.[app])]));
}

/** Consultation form values → body fields for POST / PUT /consultations. */
export function toPayload(form) {
  const symptoms = String(form.symptoms || '')
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);

  const vitals = vitalsToApi(form.vitals);

  const mobility = Object.fromEntries(MOBILITY_KEYS.map(([app, api]) => [api, text(form.mobility?.[app])]));
  const hasMobility = Object.values(mobility).some(x => x !== null);

  const body = {
    chief_complaint: text(form.chiefComplaint),
    symptoms,
    diagnosis: text(form.diagnosis),
    observations: text(form.observations),
    doctor_notes: text(form.doctorNotes),
    treatment_recommendations: text(form.recommendations),
    mobility_assessment: hasMobility ? mobility : null,
  };
  // The API rejects an empty vitals object, so send it only when something was measured.
  if (Object.keys(vitals).length) body.vitals = vitals;
  return body;
}

/** Consultation → form values (all strings, as the inputs expect). */
export function toForm(c) {
  const s = v => (v === null || v === undefined ? '' : String(v));
  return {
    chiefComplaint: c?.chiefComplaint || '',
    symptoms: (c?.symptoms || []).join('\n'),
    diagnosis: c?.diagnosis || '',
    observations: c?.observations || '',
    doctorNotes: c?.doctorNotes || '',
    recommendations: c?.recommendations || '',
    vitals: vitalsToForm(c?.vitals),
    mobility: Object.fromEntries(MOBILITY_KEYS.map(([app]) => [app, s(c?.mobility?.[app])])),
    revisionReason: '',
  };
}

const listOf = data => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.consultations)) return data.consultations;
  return [];
};

const newestFirst = (x, y) => (y.date || '').localeCompare(x.date || '');

const consultationService = {
  async list(params = {}) {
    return listOf(unwrap(await apiClient.get(ENDPOINT, { params: { limit: 100, ...params } })))
      .map(fromApi)
      .sort(newestFirst);
  },

  async listByPatient(patientId) {
    return consultationService.list({ patient_id: patientId });
  },

  async listByDoctor(doctorId) {
    return consultationService.list({ doctor_id: doctorId });
  },

  async get(id) {
    return fromApi(unwrap(await apiClient.get(`${ENDPOINT}/${id}`)));
  },

  /** Starts the consultation for an appointment (In Progress by default). */
  async create(appointmentId, form, status = CONSULTATION_STATUS.IN_PROGRESS) {
    const body = { appointment_id: Number(appointmentId), ...toPayload(form), status };
    return fromApi(unwrap(await apiClient.post(ENDPOINT, body)));
  },

  /** Partial update. A completed consultation needs a revision reason (the server keeps history). */
  async update(id, form, revisionReason, status) {
    const body = toPayload(form);
    const reason = text(revisionReason);
    if (reason) body.revision_reason = reason;
    if (status) body.status = status;
    return fromApi(unwrap(await apiClient.put(`${ENDPOINT}/${id}`, body)));
  },

  /** Marks it Completed; the server also completes the appointment. */
  async complete(id) {
    return fromApi(unwrap(await apiClient.patch(`${ENDPOINT}/${id}/complete`)));
  },
};

export default consultationService;
