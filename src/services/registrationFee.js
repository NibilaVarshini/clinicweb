import { listChargesByPatient } from './patientChargeService';
import { listPayments } from './receptionistPaymentService';

/** First visit collects the registration fee. Later visits collect the return-visit fee. */
export const REGISTRATION_FEE = 500;
export const REVISIT_FEE = 50;
export const REGISTRATION_CHARGE = 'Registration fee';
export const REVISIT_CHARGE = 'Visit fee';

const money = value => Math.round(Number(value || 0) * 100) / 100;

/** Fee plus GST, using the clinic GST rate. */
export function feeBill(fee, gstRate = 0) {
  const amount = money(fee);
  const gst = money(amount * Number(gstRate || 0));
  return { fee: amount, gstRate: Number(gstRate || 0), gst, total: money(amount + gst) };
}

/** Registration fee plus GST, using the clinic GST rate. */
export function registrationBill(gstRate = 0) {
  return feeBill(REGISTRATION_FEE, gstRate);
}

/**
 * A patient owes the registration fee until a paid registration bill or charge exists.
 * After that, a receptionist visit collects the return-visit fee.
 */
export async function visitPaymentDue(patientId) {
  const [payments, charges] = await Promise.all([
    listPayments({ patient_id: patientId }).catch(() => []),
    listChargesByPatient(patientId).catch(() => []),
  ]);
  const registered =
    payments.some(payment => payment.visitType === 'new' && String(payment.patientId) === String(patientId)) ||
    charges.some(charge => charge.treatment === REGISTRATION_CHARGE && charge.status === 'Paid');
  const treatment = registered ? REVISIT_CHARGE : REGISTRATION_CHARGE;
  const pending =
    charges.find(
      charge => charge.treatment === treatment && charge.status === 'Pending' && String(charge.patientId) === String(patientId),
    ) || null;
  return {
    kind: registered ? 'revisit' : 'registration',
    treatment,
    fee: registered ? REVISIT_FEE : REGISTRATION_FEE,
    pending,
    due: !registered,
  };
}

/** Kept for callers that only need the registration check. */
export async function registrationStatus(patientId) {
  const due = await visitPaymentDue(patientId);
  return { due: due.due, pending: due.kind === 'registration' ? due.pending : null };
}
