import { listChargesByPatient } from './patientChargeService';
import { listPayments } from './receptionistPaymentService';

/** First-visit registration fee collected at the front desk. */
export const REGISTRATION_FEE = 500;
export const REGISTRATION_CHARGE = 'Registration fee';

const money = value => Math.round(Number(value || 0) * 100) / 100;

/** Registration fee plus GST, using the clinic GST rate. */
export function registrationBill(gstRate = 0) {
  const fee = REGISTRATION_FEE;
  const gst = money(fee * Number(gstRate || 0));
  return { fee, gstRate: Number(gstRate || 0), gst, total: money(fee + gst) };
}

/**
 * A patient owes the registration fee until a paid registration bill or a
 * paid registration charge exists. An unpaid charge stays Pending.
 */
export async function registrationStatus(patientId) {
  const [payments, charges] = await Promise.all([
    listPayments({ patient_id: patientId }).catch(() => []),
    listChargesByPatient(patientId).catch(() => []),
  ]);
  const paid =
    payments.some(payment => payment.visitType === 'new' && String(payment.patientId) === String(patientId)) ||
    charges.some(charge => charge.treatment === REGISTRATION_CHARGE && charge.status === 'Paid');
  const pending = charges.find(charge => charge.treatment === REGISTRATION_CHARGE && charge.status === 'Pending') || null;
  return { due: !paid, pending };
}
