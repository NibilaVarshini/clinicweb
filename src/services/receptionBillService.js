// Reception bills: every payment is a bill, and each printed copy is logged
// on the server (POST /payments/:id/prints), so reprints are counted for all.
import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import { CLINIC } from '../config/config';
import { billNumber, getPayment, listPayments, modeLabel, printFromApi } from './receptionistPaymentService';
import { rupees } from '../utils/format';

/** Print header: the bill's own snapshot first, then the template passed in, then the app defaults. */
function clinicHeader(payment, clinic = {}) {
  const c = payment?.clinicSnapshot || {};
  const pick = key => c[key] || clinic[key] || '';
  return {
    name: c.clinicName || clinic.clinicName || clinic.name || CLINIC.name,
    tagline: pick('tagline') || CLINIC.tagline,
    address: pick('address') || CLINIC.address,
    phone: pick('phone') || CLINIC.phone,
    email: pick('email') || CLINIC.email,
    registration: pick('registration'),
    gstin: pick('gstin'),
    footerNote: pick('footerNote') || 'This document is computer generated.',
  };
}

/** A payment as a bill row for the admin list (the old archive shape). */
function billFromPayment(payment) {
  return {
    id: payment.id,
    paymentId: payment.id,
    billNo: billNumber(payment),
    payment,
    clinic: clinicHeader(payment),
    generatedAt: payment.collectedAt,
    generatedBy: payment.collectedBy || 'Reception',
    prints: payment.prints || [],
    printCount: payment.printCount ?? (payment.prints || []).length,
  };
}

/** Kept for callers: the server keeps every bill, so there is nothing to archive. */
export async function archiveBill() {
  return null;
}

/** Every bill (payment), newest first. `params` are /payments filters. */
export async function listReceptionBills(params = {}) {
  const payments = await listPayments(params);
  return payments.map(billFromPayment);
}

/** One bill by payment id. */
export async function getReceptionBill(id) {
  return billFromPayment(await getPayment(id));
}

/** Logs a printed copy. Copy 2 onwards is a reprint unless `reprint` says otherwise. */
export async function recordBillPrint({ paymentId, reprint }) {
  const data = unwrap(await apiClient.post(`/payments/${paymentId}/prints`, reprint == null ? {} : { reprint: !!reprint }));
  return { print: printFromApi(data.print), prints: (data.prints || []).map(printFromApi) };
}

export function billToHtml(payment, clinic = {}) {
  const header = clinicHeader(payment, clinic);
  const billNo = billNumber(payment);
  const date = payment.collectedAt ? new Date(payment.collectedAt).toLocaleString('en-IN') : '—';
  const ageGender = [payment.patientAge ? `${payment.patientAge} yrs` : null, payment.patientGender].filter(Boolean).join(' · ');
  const pct = rate => `${(Number(rate || 0) * 100).toFixed(0)}%`;
  const rows = [
    ['Bill no', billNo],
    ['Date', date],
    ['Patient', payment.patientName || '—'],
    ['Patient ID', payment.patientCode || '—'],
    ['Phone', payment.patientPhone || '—'],
    ['Age / gender', ageGender || '—'],
    ['Doctor', payment.doctorName || '—'],
    ['Visit type', payment.visitType === 'new' ? 'New patient' : payment.visitType === 'treatment' ? 'Treatment payment' : 'Existing patient'],
    ['Charge', payment.chargeType || 'Fee'],
    [payment.chargeType || 'Fee', rupees(payment.fee)],
    [`CGST (${pct(payment.cgstRate)})`, rupees(payment.cgst)],
    [`SGST (${pct(payment.sgstRate)})`, rupees(payment.sgst)],
    [`GST (${pct(payment.gstRate)})`, rupees(payment.gst)],
    ['Total amount', rupees(payment.total)],
    ['Payment method', modeLabel(payment.mode)],
    ...(payment.mode === 'UPI' ? [['UPI mobile', payment.upiMobile || payment.ref || '—']] : []),
    ['Status', payment.status || 'Paid'],
  ];

  const body = rows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(billNo)}</title>
    <style>
      body { font-family: sans-serif; color: #14233A; padding: 24px; }
      h1 { color: #0A7C78; margin: 0 0 4px; font-size: 22px; }
      .muted { color: #4A5B70; font-size: 13px; margin: 2px 0; }
      h2 { font-size: 16px; margin: 20px 0 8px; }
      table { width: 100%; border-collapse: collapse; }
      td { border: 1px solid #E3E9EF; padding: 8px 10px; font-size: 14px; }
      td:first-child { width: 42%; color: #4A5B70; }
      .paid { color: #22A06B; font-weight: 700; }
      .footer { margin-top: 20px; text-align: center; color: #8494A7; font-size: 12px; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(header.name)}</h1>
    <p class="muted">${escapeHtml(header.address)}</p>
    <p class="muted">${escapeHtml([header.phone, header.email].filter(Boolean).join(' · '))}</p>
    ${header.gstin ? `<p class="muted">GSTIN ${escapeHtml(header.gstin)}</p>` : ''}
    ${header.registration ? `<p class="muted">Reg ${escapeHtml(header.registration)}</p>` : ''}
    <h2>Tax invoice / receipt <span class="paid">${escapeHtml(payment.status || 'Paid')}</span></h2>
    <table>${body}</table>
    <p class="footer">${escapeHtml(header.footerNote)}</p>
  </body>
</html>`;
}

/** The header a bill shows on screen (same rules as the printed copy). */
export { clinicHeader };

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
