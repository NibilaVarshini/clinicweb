import { useNavigate } from 'react-router-dom';
import { DataTable, EmptyState, SectionHeader, StatusBadge } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import { listReceptionBills } from '../../services/receptionBillService';
import { modeLabel } from '../../services/receptionistPaymentService';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage } from './adminParts';

export default function AdminReceptionBillsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listReceptionBills);
  const bills = data || [];

  return (
    <AdminPage
      title="Reception Bills"
      subtitle="Every bill from the front desk and admin"
      back={paths.admin.printouts}
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}>
      <SectionHeader title="Tracked bills" />
      {bills.length ? (
        <DataTable
          rows={bills}
          pageSize={25}
          onRowClick={bill => navigate(paths.admin.bill(bill.paymentId))}
          columns={[
            { key: 'billNo', label: 'Bill no.', sortable: true, className: 'font-semibold text-primary' },
            {
              key: 'patient',
              label: 'Patient',
              sortable: true,
              sortValue: b => b.payment?.patientName || '',
              render: b => (
                <>
                  <p className="font-medium">{b.payment?.patientName || '—'}</p>
                  <p className="text-xs text-ink-muted">{b.payment?.patientCode || '—'}</p>
                </>
              ),
            },
            { key: 'chargeType', label: 'Type · mode', render: b => `${b.payment?.chargeType || 'Fee'} · ${modeLabel(b.payment?.mode)}` },
            {
              key: 'generatedAt',
              label: 'Generated',
              sortable: true,
              render: b => (
                <>
                  <p>{formatWhen(b.generatedAt)}</p>
                  {b.generatedBy ? <p className="text-xs text-ink-muted">{b.generatedBy}</p> : null}
                </>
              ),
            },
            {
              key: 'prints',
              label: 'Copies',
              sortable: true,
              sortValue: b => b.printCount || 0,
              render: b => {
                const copies = b.printCount || 0;
                if (!copies) return <StatusBadge label="Not printed yet" />;
                return (
                  <p className="font-medium">
                    {copies} print {copies === 1 ? 'copy' : 'copies'}
                    {copies > 1 ? <span className="block text-xs text-ink-muted">{copies - 1} reprint{copies > 2 ? 's' : ''}</span> : null}
                  </p>
                );
              },
            },
            {
              key: 'total',
              label: 'Amount',
              align: 'right',
              sortable: true,
              sortValue: b => Number(b.payment?.total || 0),
              render: b => <span className="font-semibold">{rupees(b.payment?.total)}</span>,
            },
          ]}
        />
      ) : (
        <EmptyState title="No reception bills" message="Bills appear here after the receptionist collects payment." />
      )}
    </AdminPage>
  );
}
