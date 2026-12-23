import { useNavigate } from 'react-router-dom';
import { Pill } from 'lucide-react';
import { Card, EmptyState, ErrorState, PageHeader, SectionHeader, Spinner } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import { billNumber, listPayments, modeLabel } from '../../services/receptionistPaymentService';
import { listPendingCharges } from '../../services/patientChargeService';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';

async function loadReceptionPayments() {
  const [payments, pending] = await Promise.all([listPayments(), listPendingCharges()]);
  return { payments, pending };
}

/** Link to the collect-payment page for a pending charge. */
const collectUrl = charge =>
  `${paths.paymentCollect}?${new URLSearchParams({
    patientId: charge.patientId,
    visitType: charge.treatment === 'Registration fee' ? 'new' : charge.treatment === 'Visit fee' ? 'old' : 'treatment',
    chargeId: charge.id,
    ...(charge.appointmentId ? { appointmentId: charge.appointmentId } : {}),
  })}`;

/** "Prescription · 3 medicines · ≈ ₹420" when the doctor prescribed medicines for this bill. */
const prescriptionSummary = charge => {
  const count = charge.prescriptionItemCount;
  if (!count) return '';
  return [
    'Prescription',
    `${count} medicine${count === 1 ? '' : 's'}`,
    charge.prescriptionEstimate > 0 ? `≈ ${rupees(charge.prescriptionEstimate)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
};

export default function ReceptionistPaymentsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(loadReceptionPayments, [], { refetchOnFocus: true });

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Payments" />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Payments" />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const payments = data.payments || [];
  const pending = data.pending || [];

  return (
    <>
      <PageHeader title="Payments" subtitle="Pending bills and payment history" />

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <SectionHeader title={`Pending bills${pending.length ? ` (${pending.length})` : ''}`} />
          {pending.length ? (
            <div className="flex flex-col gap-3">
              {pending.map(charge => (
                <Card key={charge.id} onClick={() => navigate(collectUrl(charge))}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{charge.patientName}</p>
                    <p className="font-bold">{rupees(charge.amount)}</p>
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {charge.patientCode || '—'} · {charge.treatment}
                  </p>
                  <p className="text-sm text-ink-muted">
                    {charge.doctorName || 'Doctor'} · {formatWhen(charge.createdAt)}
                  </p>
                  {charge.prescriptionItemCount ? (
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-primary">
                      <Pill className="size-4 shrink-0" />
                      {prescriptionSummary(charge)}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm font-semibold text-warning">Pending · Collect payment</p>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState title="No pending bills" message="Visit fees and treatment payments appear here, with the doctor's prescription, for collection." />
            </Card>
          )}
        </section>

        <section>
          <SectionHeader title="Payment history" />
          {payments.length ? (
            <div className="flex flex-col gap-3">
              {payments.map(p => (
                <Card key={p.id} onClick={() => navigate(paths.paymentBill(p.id))}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{p.patientName}</p>
                    <p className="font-bold">{rupees(p.total)}</p>
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {billNumber(p)} · {p.patientCode || '—'} · {p.chargeType} · {modeLabel(p.mode)}
                  </p>
                  <p className="text-sm text-ink-muted">
                    Fee {rupees(p.fee)} · GST {rupees(p.gst)} · {formatWhen(p.collectedAt)}
                  </p>
                  {p.mode === 'UPI' && (p.upiMobile || p.ref) ? <p className="text-xs text-ink-muted">UPI mobile {p.upiMobile || p.ref}</p> : null}
                  <p className="mt-2 text-sm font-semibold text-primary">View bill</p>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState title="No payments yet" message="Collected registration, consultation and treatment bills are tracked here." />
            </Card>
          )}
        </section>
      </div>
    </>
  );
}
