// Front-desk payments and bills (GET/POST /payments). The server assigns the
// bill number, computes GST from the clinic settings and, for a treatment
// payment, marks the payment request paid in the same transaction.
// A bill can be itemised (consultation + medicines); GST is charged on every
// line except medicines.
import apiClient from './apiClient';
import { unwrap, unwrapRecord } from './createCrudService';
import { copyText } from './printService';
import { CLINIC } from '../config/config';
import { rupees } from '../utils/format';

const money = value => Math.round(Number(value || 0) * 100) / 100;
const str = v => (v === null || v === undefined ? '' : String(v));
const blank = v => (v === '' || v === undefined ? null : v);

/** API clinic_snapshot / print template -> camelCase header. */
export function templateFromApi(t) {
  if (!t) return null;
  return {
    clinicName: t.clinic_name || '',
    tagline: t.tagline || '',
    address: t.address || '',
    phone: t.phone || '',
    email: t.email || '',
    registration: t.registration || '',
    gstin: t.gstin || '',
    footerNote: t.footer_note || '',
    gstRate: t.gst_rate === undefined || t.gst_rate === null ? CLINIC.gstRate : Number(t.gst_rate),
    registrationFee:
      t.registration_fee === undefined || t.registration_fee === null ? CLINIC.registrationFee : Number(t.registration_fee),
  };
}

function statusOf(total, refunded) {
  if (refunded > 0 && refunded >= total) return 'Refunded';
  if (refunded > 0) return 'Partially refunded';
  return 'Paid';
}

export const printFromApi = row => ({
  id: String(row.print_job_id),
  copyNo: row.copy_no,
  reprint: !!row.reprint,
  printedAt: row.printed_at,
  printedBy: row.printed_by_name || '',
});

/** Line kinds that carry no GST (must match the server's NO_GST_ITEM_TYPES). */
export const NO_GST_ITEM_TYPES = ['medicine'];

/** API bill line -> camelCase. */
export const itemFromApi = row => ({
  id: String(row.item_id ?? row.line_no),
  lineNo: row.line_no,
  type: row.item_type,
  description: row.description || '',
  medicineId: row.medicine_id != null ? String(row.medicine_id) : null,
  qty: Number(row.quantity || 0),
  unitPrice: Number(row.unit_price || 0),
  amount: Number(row.amount || 0),
  gstApplicable: !!row.gst_applicable,
});

/** API payment -> the shape the bill and payment pages use. */
export function paymentFromApi(row) {
  const details = row.patient_details || {};
  const gstRate = Number(row.gst_rate || 0);
  const total = Number(row.total || 0);
  const refundedTotal = Number(row.refunded_total || 0);
  const prints = (row.prints || []).map(printFromApi);
  return {
    id: String(row.payment_id),
    billNo: row.bill_no,
    patientId: row.patient_id ? String(row.patient_id) : null,
    patientName: row.patient_name || '',
    patientCode: row.patient_code || '',
    patientPhone: row.patient_phone || '',
    patientGender: str(details.gender),
    patientAge: str(details.age),
    patientAddress: str(details.address),
    doctorId: row.doctor_id ? String(row.doctor_id) : null,
    doctorName: row.doctor_name || '',
    visitType: row.visit_type,
    chargeType: row.charge_type || '',
    fee: Number(row.fee || 0),
    gstRate,
    cgstRate: gstRate / 2,
    sgstRate: gstRate / 2,
    cgst: Number(row.cgst || 0),
    sgst: Number(row.sgst || 0),
    gst: Number(row.gst || 0),
    total,
    mode: row.mode,
    ref: row.reference || '',
    upiMobile: row.upi_mobile || '',
    note: row.note || '',
    chargeId: row.charge_id ? String(row.charge_id) : null,
    appointmentId: row.appointment_id ? String(row.appointment_id) : null,
    items: (row.items || []).map(itemFromApi),
    source: row.source,
    clinicSnapshot: templateFromApi(row.clinic_snapshot),
    collectedOn: row.collected_on,
    collectedAt: row.collected_at,
    collectedBy: row.collected_by_name || '',
    refundedTotal,
    status: statusOf(total, refundedTotal),
    prints,
    printCount: row.print_count ?? prints.length,
  };
}

/** 'COD' on the front desk is cash. */
export const apiMode = mode => (mode === 'COD' || mode === 'Cash' ? 'Cash' : 'UPI');

/** How a mode reads at the front desk. */
export const modeLabel = mode => (mode === 'Cash' ? 'COD' : mode || '—');

export const itemTypeOf = visitType => (visitType === 'new' ? 'registration' : visitType === 'treatment' ? 'treatment' : 'consultation');

export const fallbackChargeType = visitType =>
  visitType === 'new' ? 'Registration fee' : visitType === 'treatment' ? 'Treatment fee' : 'Visit fee';

/**
 * On-screen bill preview before collecting. The server recomputes the same
 * numbers when the payment is saved. `gstRate` comes from the print template.
 *
 * With `items` ([{ type, description, medicineId?, qty, unitPrice }]) the bill
 * is itemised and GST is charged only on non-medicine lines. Without them the
 * bill is one line of `fee` (registration, consultation or treatment).
 */
export function buildBill({ visitType, fee, chargeType, gstRate = CLINIC.gstRate, items }) {
  const itemised = Array.isArray(items);
  const sourceLines = itemised
    ? items
    : [{ type: itemTypeOf(visitType), description: chargeType || fallbackChargeType(visitType), qty: 1, unitPrice: fee }];
  const lines = sourceLines.map(line => {
    const qty = Number(line.qty) || 0;
    const unitPrice = money(line.unitPrice);
    return {
      ...line,
      qty,
      unitPrice,
      amount: money(qty * unitPrice),
      gstApplicable: !NO_GST_ITEM_TYPES.includes(line.type),
    };
  });
  const subtotal = money(lines.reduce((sum, l) => sum + l.amount, 0));
  const taxable = money(lines.filter(l => l.gstApplicable).reduce((sum, l) => sum + l.amount, 0));
  const medicinesTotal = money(lines.filter(l => l.type === 'medicine').reduce((sum, l) => sum + l.amount, 0));
  const gst = money(taxable * gstRate);
  const cgst = money(gst / 2);
  const sgst = money(gst - cgst);
  return {
    visitType,
    chargeType: chargeType || lines.find(l => l.type !== 'medicine')?.description || fallbackChargeType(visitType),
    items: itemised ? lines : undefined,
    fee: subtotal,
    taxable,
    medicinesTotal,
    gstRate,
    cgstRate: gstRate / 2,
    sgstRate: gstRate / 2,
    cgst,
    sgst,
    gst,
    total: money(subtotal + gst),
  };
}

/** Bill line -> API item. A catalogue medicine is sent by id (the server takes its name). */
const itemToApi = line => {
  const item = { item_type: line.type, quantity: Number(line.qty), unit_price: money(line.unitPrice) };
  if (line.medicineId) item.medicine_id = Number(line.medicineId);
  else item.description = String(line.description || '').trim();
  return item;
};

export function billNumber(payment) {
  return payment?.billNo || '—';
}

/** Payments, newest first. `params` are the API filters (date, from_date, mode, patient_id, search, limit…). */
export async function listPayments(params = {}) {
  const data = unwrap(await apiClient.get('/payments', { params: { limit: 100, ...params } }));
  return (data.payments || []).map(paymentFromApi);
}

/** Payments with the API's totals ({ upi, cash, total, count }) over the same filters. */
export async function listPaymentsWithTotals(params = {}) {
  const data = unwrap(await apiClient.get('/payments', { params: { limit: 100, ...params } }));
  return { payments: (data.payments || []).map(paymentFromApi), totals: data.totals || { upi: 0, cash: 0, total: 0, count: 0 } };
}

export async function getPayment(id) {
  return paymentFromApi(unwrapRecord(await apiClient.get(`/payments/${id}`)));
}

/**
 * Records a front-desk payment. `entry` is what the collect page builds:
 * patientId, visitType, doctorId, chargeId, appointmentId, mode, upiMobile,
 * chargeType, fee or items, patientGender / patientAge / patientAddress.
 */
export async function recordPayment(entry) {
  // A pending request (chargeId) is also collected itemised: the desk's fee plus the prescribed medicines.
  const itemised = Array.isArray(entry.items) && entry.items.length > 0;
  const body = {
    patient_id: entry.patientId ? Number(entry.patientId) : undefined,
    appointment_id: entry.appointmentId ? Number(entry.appointmentId) : undefined,
    patient_name: entry.patientId ? undefined : entry.patientName,
    doctor_id: entry.doctorId ? Number(entry.doctorId) : null,
    visit_type: entry.visitType || 'other',
    charge_type: itemised ? null : entry.chargeType || null,
    fee: entry.chargeId || itemised ? undefined : money(entry.fee),
    items: itemised ? entry.items.map(itemToApi) : undefined,
    apply_gst: entry.applyGst,
    mode: apiMode(entry.mode),
    reference: blank(entry.ref) && entry.ref !== 'COD' ? entry.ref : null,
    upi_mobile: apiMode(entry.mode) === 'UPI' ? blank(entry.upiMobile) : null,
    note: blank(entry.note),
    charge_id: entry.chargeId ? Number(entry.chargeId) : undefined,
    patient_details: {
      gender: entry.patientGender || '',
      age: entry.patientAge ? String(entry.patientAge) : '',
      address: entry.patientAddress || '',
    },
  };
  return paymentFromApi(unwrapRecord(await apiClient.post('/payments', body)));
}

export function billToText(payment, clinic = {}) {
  const header = [
    clinic.clinicName || clinic.name || CLINIC.name,
    clinic.address || CLINIC.address,
    [clinic.phone || CLINIC.phone, clinic.email || CLINIC.email].filter(Boolean).join(' · '),
    clinic.gstin ? `GSTIN ${clinic.gstin}` : null,
    clinic.registration ? `Reg ${clinic.registration}` : null,
  ].filter(Boolean);

  const lines = [
    ...header,
    '',
    'TAX INVOICE / RECEIPT',
    `Bill no: ${billNumber(payment)}`,
    `Date: ${payment.collectedAt ? new Date(payment.collectedAt).toLocaleString('en-IN') : '—'}`,
    `Status: ${payment.status || 'Paid'}`,
    '',
    `Patient: ${payment.patientName || '—'}`,
    `Patient ID: ${payment.patientCode || '—'}`,
    payment.patientPhone ? `Phone: ${payment.patientPhone}` : null,
    payment.doctorName ? `Doctor: ${payment.doctorName}` : null,
    `Visit: ${payment.visitType === 'new' ? 'New patient' : payment.visitType === 'treatment' ? 'Treatment payment' : 'Existing patient'}`,
    '',
    ...(payment.items?.length
      ? [
          ...payment.items.map(
            (it, i) => `${i + 1}. ${it.description}${it.qty !== 1 ? ` × ${it.qty} @ ${rupees(it.unitPrice)}` : ''}: ${rupees(it.amount)}`,
          ),
          `Subtotal: ${rupees(payment.fee)}`,
          `CGST (excl. medicines): ${rupees(payment.cgst)}`,
          `SGST (excl. medicines): ${rupees(payment.sgst)}`,
        ]
      : [
          `${payment.chargeType || 'Fee'}: ${rupees(payment.fee)}`,
          `CGST: ${rupees(payment.cgst)}`,
          `SGST: ${rupees(payment.sgst)}`,
          `GST: ${rupees(payment.gst)}`,
        ]),
    `Total: ${rupees(payment.total)}`,
    '',
    `Payment method: ${modeLabel(payment.mode)}`,
    payment.mode === 'UPI' && (payment.upiMobile || payment.ref) ? `UPI mobile: ${payment.upiMobile || payment.ref}` : null,
    '',
    clinic.footerNote || 'This document is computer generated.',
  ];

  return lines.filter(line => line != null).join('\n');
}

/** Copies the bill as text; resolves false when the browser refuses. */
export async function shareBill(payment, clinic) {
  return copyText(billToText(payment, clinic));
}
