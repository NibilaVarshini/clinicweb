// Admin billing: payments, dues (pending payment requests), refunds, cash
// closing, the print template and the income report, all from the API.
import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import settingsService from './settingsService';
import { listPaymentsWithTotals } from './receptionistPaymentService';
import { createCharge, listChargesPage } from './patientChargeService';
import { todayISO } from '../utils/date';

const num = v => Number(v || 0);

/** Today's payments (every desk), newest first, with UPI / cash totals. */
export async function listTodayPayments() {
  const { payments, totals } = await listPaymentsWithTotals({ date: todayISO() });
  return {
    payments: payments.map(p => ({ ...p, amount: p.total })),
    totals: { upi: num(totals.upi), cash: num(totals.cash), total: num(totals.total) },
  };
}

/** Admin entry: { patientName, amount, mode, ref, note }. No GST is added. */
export async function recordPayment({ patientName, amount, mode, ref, note }) {
  const data = unwrap(
    await apiClient.post('/payments', {
      patient_name: String(patientName || '').trim() || 'Walk-in',
      fee: Math.round(num(amount) * 100) / 100,
      apply_gst: false,
      visit_type: 'other',
      charge_type: 'Payment',
      mode: mode === 'Cash' ? 'Cash' : 'UPI',
      reference: ref || null,
      note: note || null,
    }),
  );
  return { id: String(data.payment_id), amount: num(data.total), billNo: data.bill_no };
}

/** Pending payment requests, one row each. */
export async function listDues() {
  const { charges } = await listChargesPage({ status: 'Pending' });
  return charges.map(c => ({
    id: c.id,
    patientId: c.patientId,
    patientName: c.patientName,
    patientCode: c.patientCode,
    treatment: c.treatment,
    doctorName: c.doctorName,
    amount: c.amount,
    raisedOn: String(c.createdAt || '').slice(0, 10),
    note: c.note,
  }));
}

/** { patientId, amount, treatment?, note? } → a pending payment request. */
export async function createDue({ patientId, amount, treatment, note }) {
  return createCharge({ patientId, amount, treatment: treatment || 'Outstanding balance', note });
}

const refundFromApi = r => ({
  id: String(r.refund_id),
  paymentId: r.payment_id ? String(r.payment_id) : null,
  billNo: r.bill_no || '',
  patientName: r.patient_name,
  amount: num(r.amount),
  mode: r.mode,
  reason: r.reason,
  recordedAt: r.created_at,
  recordedBy: r.recorded_by_name || '',
});

export async function listRefunds() {
  const data = unwrap(await apiClient.get('/refunds', { params: { limit: 100 } }));
  return (data.refunds || []).map(refundFromApi);
}

/** { paymentId?, patientName?, amount, reason, mode? } */
export async function recordRefund({ paymentId, patientName, amount, reason, mode }) {
  const body = {
    amount: Math.round(num(amount) * 100) / 100,
    reason: String(reason || '').trim(),
  };
  if (paymentId) body.payment_id = Number(paymentId);
  else body.patient_name = String(patientName || '').trim();
  if (mode) body.mode = mode;
  return refundFromApi(unwrap(await apiClient.post('/refunds', body)));
}

const closingFromApi = c => ({
  date: c.closing_date,
  openingCash: num(c.opening_cash),
  cashCollected: num(c.cash_collected),
  cashRefunded: num(c.cash_refunded),
  upiTotal: num(c.upi_total),
  expectedCash: num(c.expected_cash),
  countedCash: c.counted_cash === null || c.counted_cash === undefined ? null : num(c.counted_cash),
  difference: c.difference === null || c.difference === undefined ? null : num(c.difference),
  notes: c.notes || '',
  closed: !!c.closed,
  closedAt: c.closed_at,
  closedBy: c.closed_by_name || '',
});

/** Today's drawer: live totals until closed, then the saved closing. */
export async function getCashClosing() {
  return closingFromApi(unwrap(await apiClient.get('/cash-closings/today')));
}

export async function submitCashClosing({ countedCash, notes }) {
  return closingFromApi(
    unwrap(await apiClient.post('/cash-closings', { counted_cash: Math.round(num(countedCash) * 100) / 100, notes: notes || null })),
  );
}

export async function getPrintTemplate() {
  return settingsService.getPrintTemplate();
}

export async function savePrintTemplate(patch) {
  return settingsService.savePrintTemplate(patch);
}

/** Last `months` clinic months, oldest first: income = payments − refunds + other income. */
export async function getIncomeReport(months = 6) {
  const data = unwrap(await apiClient.get('/reports/income', { params: { months } }));
  return {
    months: (data.months || []).map(m => ({
      key: m.month,
      month: m.label,
      income: num(m.income),
      expenses: num(m.expenses),
      payments: num(m.payments),
      refunds: num(m.refunds),
      otherIncome: num(m.other_income),
    })),
    note: 'Income is payments collected, less refunds, plus other income entries.',
  };
}

/** { label, amount, incomeDate? } → other income for the report. */
export async function addReportIncome({ label, amount, incomeDate }) {
  const body = { label: String(label || '').trim() || 'Other income', amount: Math.round(num(amount) * 100) / 100 };
  if (incomeDate) body.income_date = incomeDate;
  return unwrap(await apiClient.post('/reports/income', body));
}
