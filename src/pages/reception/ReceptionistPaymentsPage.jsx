import { useNavigate } from 'react-router-dom';
import { Banknote, IndianRupee, QrCode } from 'lucide-react';
import { Card, EmptyState, ErrorState, PageHeader, SectionHeader, Spinner, StatCard } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import { billNumber, listPayments, listPaymentsWithTotals, modeLabel } from '../../services/receptionistPaymentService';
import { listPendingCharges } from '../../services/patientChargeService';
import { todayISO } from '../../utils/date';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';

async function loadReceptionPayments() {
  const [payments, today, pending] = await Promise.all([
    listPayments(),
    listPaymentsWithTotals({ date: todayISO(), limit: 1 }),
    listPendingCharges(),
  ]);
  return { payments, totals: today.totals, pending };
}

/** Link to the collect-payment page for a pending treatment charge. */
const collectUrl = charge =>
  `${paths.paymentCollect}?${new URLSearchParams({
    patientId: charge.patientId,
    visitType: charge.treatment === 'Registration fee' ? 'new' : charge.treatment === 'Visit fee' ? 'old' : 'treatment',
    chargeId: charge.id,
  })}`;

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
  const upi = Number(data.totals?.upi || 0);
  const cod = Number(data.totals?.cash || 0);

  return (
    <>
      <PageHeader title="Payments" subtitle="Collect and track every patient bill" />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatCard icon={QrCode} label="UPI today" value={rupees(upi)} color="#2F80ED" tint="#E6F0FD" />
        <StatCard icon={Banknote} label="COD today" value={rupees(cod)} color="#22A06B" tint="#E3F6EC" />
        <StatCard icon={IndianRupee} label="Total collected today" value={rupees(upi + cod)} />
      </div>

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
                  <p className="mt-2 text-sm font-semibold text-warning">Pending · Collect payment</p>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState title="No pending bills" message="Treatment payments from the doctor appear here for collection." />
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
