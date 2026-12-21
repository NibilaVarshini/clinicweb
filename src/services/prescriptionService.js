import { copyText } from './printService';
import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import { fromApi as patientFromApi } from './patientService';
import { fromApi as doctorFromApi } from './doctorService';
import { CLINIC } from '../config/config';
import { formatDate } from '../utils/date';

const ENDPOINT = '/prescriptions';
export const MAX_ITEMS = 30;

const str = v => (v === null || v === undefined ? '' : String(v));
const isoDate = v => (typeof v === 'string' ? v.slice(0, 10) : '');
const text = v => {
  const t = typeof v === 'string' ? v.trim() : '';
  return t || null;
};

/** Backend prescription → the shape the screens and the share text use. */
export function fromApi(row) {
  if (!row || typeof row !== 'object') return row;
  const patient = row.patient ? patientFromApi(row.patient) : undefined;
  const doctor = row.doctor ? doctorFromApi(row.doctor) : undefined;
  return {
    id: str(row.prescription_id ?? row.id),
    consultationId: str(row.consultation_id ?? row.consultation?.consultation_id),
    appointmentId: str(row.appointment_id),
    consultationStatus: row.consultation?.status || '',
    diagnosis: row.consultation?.diagnosis || '',
    date: isoDate(row.prescribed_date || row.created_at),
    version: row.version || 1,
    notes: row.general_instructions || '',
    items: (Array.isArray(row.items) ? row.items : []).map(i => ({
      medicineId: i.medicine_id != null ? str(i.medicine_id) : null,
      name: i.medicine_name || '',
      type: i.medicine_type || '',
      dosage: i.dosage || '',
      frequency: i.frequency || '',
      duration: i.duration || '',
      instructions: i.instructions || '',
      // Current catalogue price (null when the medicine has none or is not in the catalogue).
      unitPrice: i.unit_price === null || i.unit_price === undefined ? null : Number(i.unit_price),
    })),
    patient,
    doctor,
    patientId: str(row.patient?.patient_id ?? row.patient_id),
    doctorId: str(row.doctor?.doctor_id ?? row.doctor_id),
  };
}

/**
 * Editor lines → API items. A catalogue medicine is sent by id (the server
 * takes the name from the catalogue); a custom one by name.
 */
export function toItemsPayload(items) {
  return items.map(i => {
    const line = {
      dosage: i.dosage.trim(),
      frequency: i.frequency.trim(),
      duration: i.duration.trim(),
      instructions: text(i.instructions),
    };
    if (i.medicineId) line.medicine_id = Number(i.medicineId);
    else line.medicine_name = i.name.trim();
    return line;
  });
}

export function prescriptionToText(rx, { patient, doctor } = {}) {
  const p = patient || rx.patient;
  const d = doctor || rx.doctor;
  const lines = [
    CLINIC.name,
    CLINIC.address,
    '',
    `Prescription – ${formatDate(rx.date)}`,
    p ? `Patient: ${p.name}${p.patientCode ? ` (${p.patientCode})` : ''}` : null,
    d ? `Doctor: ${d.name}${d.qualification ? `, ${d.qualification}` : ''}` : null,
    '',
    ...rx.items.map(
      (item, i) =>
        `${i + 1}. ${item.name}\n   ${item.dosage} · ${item.frequency} · ${item.duration}${
          item.instructions ? `\n   ${item.instructions}` : ''
        }`,
    ),
    rx.notes ? `\nNotes: ${rx.notes}` : null,
  ];
  return lines.filter(l => l !== null).join('\n');
}

const listOf = data => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.prescriptions)) return data.prescriptions;
  return [];
};

const newestFirst = (x, y) => (y.date || '').localeCompare(x.date || '');

const prescriptionService = {
  async list(params = {}) {
    return listOf(unwrap(await apiClient.get(ENDPOINT, { params: { limit: 100, ...params } })))
      .map(fromApi)
      .sort(newestFirst);
  },

  async listByPatient(patientId) {
    return prescriptionService.list({ patient_id: patientId });
  },

  async listByDoctor(doctorId) {
    return prescriptionService.list({ doctor_id: doctorId });
  },

  /** The prescription written for one appointment's consultation, or null. */
  async getByAppointment(appointmentId) {
    const list = await prescriptionService.list({ appointment_id: appointmentId, limit: 1 });
    return list[0] || null;
  },

  async get(id) {
    return fromApi(unwrap(await apiClient.get(`${ENDPOINT}/${id}`)));
  },

  async create(consultationId, items, notes) {
    const body = {
      consultation_id: Number(consultationId),
      items: toItemsPayload(items),
      general_instructions: text(notes),
    };
    return fromApi(unwrap(await apiClient.post(ENDPOINT, body)));
  },

  /** Replaces every item. A completed consultation needs a revision reason. */
  async update(id, items, notes, revisionReason) {
    const body = { items: toItemsPayload(items), general_instructions: text(notes) };
    const reason = text(revisionReason);
    if (reason) body.revision_reason = reason;
    return fromApi(unwrap(await apiClient.put(`${ENDPOINT}/${id}`, body)));
  },

  /**
   * Copies the prescription as text. A server-generated PDF
   * (GET /prescriptions/:id/pdf) replaces this once the backend offers it.
   */
  async share(rx, context) {
    return copyText(prescriptionToText(rx, context));
  },
};

export default prescriptionService;
