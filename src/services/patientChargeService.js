// Payment requests ("dues"): raised for a patient's treatment and collected
// at the front desk (GET/POST /charges). Collecting one is a payment that
// carries its chargeId; the server marks the request paid.
import apiClient from './apiClient';
import { unwrap } from './createCrudService';

export const chargeFromApi = row => ({
  id: String(row.charge_id),
  patientId: String(row.patient_id),
  patientName: row.patient_name || '',
  patientCode: row.patient_code || '',
  patientPhone: row.patient_phone || '',
  doctorId: row.doctor_id ? String(row.doctor_id) : null,
  doctorName: row.doctor_name || '',
  treatment: row.treatment || '',
  amount: Number(row.amount || 0),
  status: row.status,
  note: row.note || '',
  paymentId: row.payment_id ? String(row.payment_id) : '',
  createdBy: row.created_by_name || '',
  createdAt: row.created_at,
  paidAt: row.paid_at,
  appointmentId: row.appointment_id ? String(row.appointment_id) : null,
  // The doctor's prescription to bill with this request (its visit's, or the latest since it was raised).
  prescriptionId: row.prescription_id ? String(row.prescription_id) : null,
  prescriptionItemCount: Number(row.prescription_item_count || 0),
  prescriptionEstimate: Number(row.prescription_estimate || 0),
});

/** Charges with the API's pending stats. `params`: patient_id, doctor_id, status, page, limit. */
export async function listChargesPage(params = {}) {
  const data = unwrap(await apiClient.get('/charges', { params: { limit: 100, ...params } }));
  return {
    charges: (data.charges || []).map(chargeFromApi),
    stats: { pendingCount: data.stats?.pending_count || 0, pendingTotal: Number(data.stats?.pending_total || 0) },
  };
}

export async function listCharges(params = {}) {
  return (await listChargesPage(params)).charges;
}

export async function listChargesByPatient(patientId) {
  return listCharges({ patient_id: patientId });
}

export async function listPendingCharges() {
  return listCharges({ status: 'Pending' });
}

export async function getCharge(id) {
  try {
    return chargeFromApi(unwrap(await apiClient.get(`/charges/${id}`)));
  } catch (e) {
    if (e.status === 404 || e.response?.status === 404) return null;
    throw e;
  }
}

/** { patientId, doctorId?, appointmentId?, treatment, amount, note? } */
export async function createCharge(entry) {
  const amount = Math.round(Number(entry.amount || 0) * 100) / 100;
  if (!(amount > 0)) throw new Error('Enter a valid payment amount');
  const treatment = String(entry.treatment || '').trim();
  if (!treatment) throw new Error('Enter the treatment for this payment');
  const body = {
    patient_id: Number(entry.patientId),
    doctor_id: entry.doctorId ? Number(entry.doctorId) : null,
    appointment_id: entry.appointmentId ? Number(entry.appointmentId) : null,
    treatment,
    amount,
    note: entry.note || null,
  };
  return chargeFromApi(unwrap(await apiClient.post('/charges', body)));
}

/** Admin: cancels a pending request. */
export async function cancelCharge(id) {
  return chargeFromApi(unwrap(await apiClient.patch(`/charges/${id}/cancel`)));
}

/** Kept for callers: the server marks the request paid when its payment is recorded with chargeId. */
export async function markChargePaid() {
  return null;
}
