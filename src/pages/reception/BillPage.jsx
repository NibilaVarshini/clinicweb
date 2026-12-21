import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Activity, Copy, Printer } from 'lucide-react';
import { Button, Card, ErrorState, PageHeader, Spinner } from '../../components/ui';
import RecordTable from '../../components/RecordTable';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getPrintTemplate } from '../../services/billingApi';
import { billNumber, getPayment, modeLabel, shareBill } from '../../services/receptionistPaymentService';
import { billToHtml, clinicHeader, recordBillPrint } from '../../services/receptionBillService';
import { printHtml } from '../../services/printService';
import patientService from '../../services/patientService';
import { ageFromDOB } from '../../utils/date';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field' },
  { key: 'record', label: 'Record' },
];

/** A collected payment's bill. Serves /payments/:id/bill and /admin/bills/:id (id = payment id). */
export default function BillPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { id: paymentId } = useParams();
  const adminView = useLocation().pathname.startsWith('/admin/');
  const [sharing, setSharing] = useState(false);
  const [printing, setPrinting] = useState(false);

  const { data, loading, error, reload } = useAsync(async () => {
    const payment = await getPayment(paymentId);
    if (!payment) throw new Error('Bill not found');
    const [template, patient] = await Promise.all([
      getPrintTemplate().catch(() => null),
      payment.patientId ? patientService.get(payment.patientId).catch(() => null) : Promise.resolve(null),
    ]);
    const age = payment.patientAge || (patient?.dob && ageFromDOB(patient.dob) !== '' ? String(ageFromDOB(patient.dob)) : '');
    // The bill keeps the clinic header it was made with; the current template fills any gap.
    const clinic = clinicHeader(payment, template || {});
    const hydrated = {
      ...payment,
      patientPhone: payment.patientPhone || patient?.phone || '',
      patientGender: payment.patientGender || patient?.gender || '',
      patientAge: age,
      patientAddress: payment.patientAddress || patient?.address || '',
    };
    return { payment: hydrated, clinic };
  }, [paymentId]);

  const share = async () => {
    setSharing(true);
    try {
      const copied = await shareBill(data.payment, data.clinic);
      if (copied) toast.success('Bill copied to the clipboard');
      else toast.error('Could not copy the bill');
    } catch (e) {
      toast.error(e.message || 'Could not share the bill');
    } finally {
      setSharing(false);
    }
  };

  const printBill = async () => {
    setPrinting(true);
    try {
      const billNo = billNumber(data.payment);
      await printHtml(billToHtml(data.payment, data.clinic), billNo);
      const { print } = await recordBillPrint({ paymentId: data.payment.id });
      toast.success(print?.reprint ? `Reprint logged · copy ${print.copyNo}` : `Print logged · copy ${print?.copyNo || 1}`);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not print the bill');
    } finally {
      setPrinting(false);
    }
  };

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Bill" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Bill" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const { payment, clinic } = data;
  const billNo = billNumber(payment);
  const rate = value => `${(Number(value || 0) * 100).toFixed(0)}%`;
  const paid = payment.status === 'Paid';

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Bill"
        subtitle={billNo}
        back={adminView ? paths.admin.bills : paths.payments}
        actions={
          <>
            <Button variant="outline" icon={Copy} title="Copy as text" onClick={share} loading={sharing} />
            <Button icon={Printer} title="Print bill" onClick={printBill} loading={printing} />
          </>
        }
      />

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b-2 border-primary pb-4">
          <span className="rounded-xl bg-primary p-2.5 text-white">
            <Activity className="size-6" />
          </span>
          <div>
            <p className="text-lg font-bold">{clinic.name}</p>
            <p className="text-xs text-ink-muted">{clinic.address}</p>
            <p className="text-xs text-ink-muted">
              {clinic.phone} · {clinic.email}
            </p>
            {clinic.gstin ? <p className="text-xs text-ink-muted">GSTIN {clinic.gstin}</p> : null}
            {clinic.registration ? <p className="text-xs text-ink-muted">Reg {clinic.registration}</p> : null}
          </div>
        </div>

        <div className="my-4 flex items-center justify-between">
          <p className="font-semibold">Tax invoice / receipt</p>
          <span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${paid ? 'bg-success-light text-success' : 'bg-warning-light text-warning'}`}>
            {payment.status}
          </span>
        </div>

        <RecordTable
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'bill', field: 'Bill no', record: billNo },
            { id: 'date', field: 'Date', record: formatWhen(payment.collectedAt) },
            { id: 'name', field: 'Patient', record: payment.patientName },
            { id: 'code', field: 'Patient ID', record: payment.patientCode },
            { id: 'phone', field: 'Phone', record: payment.patientPhone },
            {
              id: 'age',
              field: 'Age / gender',
              record: [payment.patientAge ? `${payment.patientAge} yrs` : null, payment.patientGender].filter(Boolean).join(' · '),
            },
            { id: 'doctor', field: 'Doctor', record: payment.doctorName },
            {
              id: 'visit',
              field: 'Visit type',
              record: payment.visitType === 'new' ? 'New patient' : payment.visitType === 'treatment' ? 'Treatment payment' : 'Existing patient',
            },
          ]}
        />

        {payment.items?.length ? (
          <>
            <div className="mt-4 overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-surface-alt text-left text-xs text-ink-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium">Description</th>
                    <th className="px-3 py-2 text-right font-medium">Qty</th>
                    <th className="px-3 py-2 text-right font-medium">Rate</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {payment.items.map((item, i) => (
                    <tr key={item.id} className="border-t border-border">
                      <td className="px-3 py-2 text-ink-muted">{i + 1}</td>
                      <td className="px-3 py-2">
                        {item.description}
                        {item.gstApplicable ? (
                          <span className="ml-2 rounded border border-primary px-1 text-[10px] font-semibold text-primary">GST</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-right">{item.qty}</td>
                      <td className="px-3 py-2 text-right">{rupees(item.unitPrice)}</td>
                      <td className="px-3 py-2 text-right font-medium">{rupees(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <RecordTable
              className="mt-4"
              columns={FIELD_COLUMNS}
              rows={[
                { id: 'subtotal', field: 'Subtotal', record: rupees(payment.fee) },
                { id: 'cgst', field: `CGST (${rate(payment.cgstRate)}, excl. medicines)`, record: rupees(payment.cgst) },
                { id: 'sgst', field: `SGST (${rate(payment.sgstRate)}, excl. medicines)`, record: rupees(payment.sgst) },
                { id: 'total', field: 'Total amount', record: rupees(payment.total) },
              ]}
            />
          </>
        ) : (
          <RecordTable
            className="mt-4"
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'charge', field: 'Charge', record: payment.chargeType },
              { id: 'fee', field: payment.chargeType || 'Fee', record: rupees(payment.fee) },
              { id: 'cgst', field: `CGST (${rate(payment.cgstRate)})`, record: rupees(payment.cgst) },
              { id: 'sgst', field: `SGST (${rate(payment.sgstRate)})`, record: rupees(payment.sgst) },
              { id: 'gst', field: `GST (${rate(payment.gstRate)})`, record: rupees(payment.gst) },
              { id: 'total', field: 'Total amount', record: rupees(payment.total) },
            ]}
          />
        )}

        <RecordTable
          className="mt-4"
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'mode', field: 'Payment method', record: modeLabel(payment.mode) },
            ...(payment.mode === 'UPI' ? [{ id: 'upi', field: 'UPI mobile', record: payment.upiMobile || payment.ref }] : []),
            { id: 'status', field: 'Status', record: payment.status || 'Paid' },
          ]}
        />

        <p className="mt-5 text-center text-xs text-ink-muted">{clinic.footerNote}</p>
      </Card>

      {payment.prints?.length ? (
        <Card className="mt-4">
          <p className="mb-2 text-sm font-semibold text-ink-secondary">Printed copies</p>
          <ul className="space-y-1 text-sm text-ink-secondary">
            {payment.prints.map(print => (
              <li key={print.id}>
                Copy {print.copyNo}
                {print.reprint ? ' · Reprint' : ''} · {print.printedBy || '—'} · {formatWhen(print.printedAt)}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="mt-4 flex justify-end">
        <Button variant="outline" title={adminView ? 'Back' : 'Done'} onClick={() => (adminView ? navigate(-1) : navigate(paths.payments))} />
      </div>
    </div>
  );
}
