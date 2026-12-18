// Pure helpers of the patient detail page (same as the mobile PatientDetailScreen).
import { CONSULTATION_STATUS } from '../../../services/consultationService';
import { APPOINTMENT_STATUS } from '../../../constants/appointmentStatus';
import { EMPTY_ASSESSMENT } from '../../../utils/patientAssessment';
import { formatDate } from '../../../utils/date';

/** The patient chart (assessment, rows, notes, documents) comes from GET /patients/:id/chart. */
export const EMPTY_CHART = { assessment: EMPTY_ASSESSMENT, version: 0, reevaluations: [], followUps: [], notes: [], documents: [] };

/** Re-evaluations and follow-ups are shown oldest first, as the API returns them. */
export const byDateThenId = (x, y) => (x.date || '').localeCompare(y.date || '') || Number(x.id) - Number(y.id);

/** Replaces the item with the same id, or appends it. */
export const upsert = (list, item) => [...list.filter(x => x.id !== item.id), item];

/** Rows that can be deleted from the edit form, and how the confirmation names them. */
export const DELETE_LABELS = { reevaluation: 're-evaluation', followUp: 'follow-up', note: 'note', document: 'document' };

export const FIELD_COLUMNS = [
  { key: 'field', label: 'Field' },
  { key: 'record', label: 'Record' },
];
export const PAYMENT_COLUMNS = [
  { key: 'treatment', label: 'Treatment' },
  { key: 'amount', label: 'Amount' },
  { key: 'status', label: 'Status' },
];
export const EMPTY_FOLLOW_UP = { date: '', findings: '', nextDate: '', remarks: '' };
export const EMPTY_REEVAL = { date: '', pain: '', findings: '', plan: '' };
export const EMPTY_PAYMENT = { treatment: '', amount: '' };

/** File types the server accepts for medical documents (5 MB at most). */
export const DOCUMENT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';

export const INACTIVE = [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW, APPOINTMENT_STATUS.COMPLETED];

export const byDateTime = (x, y) => `${x.date || ''} ${x.time || ''}`.localeCompare(`${y.date || ''} ${y.time || ''}`);

export const uniqueText = values => {
  const seen = new Set();
  const out = [];
  values.forEach(value => {
    const text = String(value || '').trim();
    const key = text.toLowerCase();
    if (!text || seen.has(key)) return;
    seen.add(key);
    out.push(text);
  });
  return out;
};

export function patientIssues(patient, appointments, consultations) {
  return uniqueText([
    patient.condition,
    ...appointments.filter(a => a.status !== APPOINTMENT_STATUS.CANCELLED).map(a => a.reason),
    ...consultations.map(c => c.chiefComplaint || c.chiefComplaints),
    ...consultations.map(c => c.diagnosis),
  ]);
}

function improvementLabel(current, previous) {
  if (current.painScore != null && previous?.painScore != null) {
    if (current.painScore < previous.painScore) return `Pain reduced ${previous.painScore} → ${current.painScore}`;
    if (current.painScore > previous.painScore) return `Pain increased ${previous.painScore} → ${current.painScore}`;
    return `Pain unchanged at ${current.painScore}`;
  }
  if (current.observations) return current.observations;
  if (current.painScore != null) return `Pain ${current.painScore}/10`;
  return '—';
}

export function sessionHistoryRows(consultations, appointments) {
  const completedConsults = [...consultations]
    .filter(c => c.status === CONSULTATION_STATUS.COMPLETED || c.status === CONSULTATION_STATUS.IN_PROGRESS)
    .sort((x, y) => (x.date || '').localeCompare(y.date || ''));

  if (completedConsults.length) {
    return completedConsults.map((c, index) => ({
      id: c.id,
      appointmentId: c.appointmentId,
      day: c.date ? formatDate(c.date) : '—',
      diagnostics: c.diagnosis || c.chiefComplaint || c.chiefComplaints || '—',
      prognosis: c.observations || c.doctorNotes || '—',
      improvement: improvementLabel(c, completedConsults[index - 1]),
    }));
  }

  return [...appointments]
    .filter(a => a.status === APPOINTMENT_STATUS.COMPLETED)
    .sort(byDateTime)
    .map(a => ({
      id: a.id,
      appointmentId: a.id,
      day: a.date ? formatDate(a.date) : '—',
      diagnostics: a.reason || '—',
      prognosis: '—',
      improvement: '—',
    }));
}

export function asTreatments(data) {
  const rows = Array.isArray(data)
    ? data
    : data && Array.isArray(data.treatment_plans)
      ? data.treatment_plans
      : data && Array.isArray(data.plans)
        ? data.plans
        : [];
  return rows.map(row => ({
    id: String(row.id ?? row.treatment_plan_id ?? ''),
    name: row.name || row.title || row.plan_name || row.diagnosis || '',
    goals: row.goals || row.details || row.description || row.notes || row.treatment_recommendations || '',
    completedSessions: row.completedSessions ?? row.completed_sessions,
    totalSessions: row.totalSessions ?? row.total_sessions,
  }));
}

/** The latest appointment that is not cancelled (a new consultation is added to it). */
export const latestAppointment = list =>
  [...(list || [])]
    .filter(a => a.status !== APPOINTMENT_STATUS.CANCELLED)
    .sort(byDateTime)
    .reverse()[0];
