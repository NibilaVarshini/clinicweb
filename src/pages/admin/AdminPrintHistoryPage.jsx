import { DataTable, EmptyState, StatusBadge } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import { listPrintJobs } from '../../services/adminApi';
import { formatWhen } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage } from './adminParts';

export default function AdminPrintHistoryPage() {
  const { data, loading, error, reload } = useAsync(listPrintJobs);
  const jobs = data || [];

  return (
    <AdminPage title="Print history" subtitle="Who printed what" back={paths.admin.printouts} ready={!!data} loading={loading} error={error} onRetry={reload}>
      {jobs.length ? (
        <DataTable
          rows={jobs}
          pageSize={25}
          columns={[
            {
              key: 'label',
              label: 'Document',
              sortable: true,
              render: j => (
                <span className="inline-flex items-center gap-2 font-medium">
                  {j.label}
                  {j.reprint ? <StatusBadge label="Reprint" color="#E8A317" bg="#FDF4DF" /> : null}
                </span>
              ),
            },
            { key: 'entityLabel', label: 'Subject', className: 'text-ink-secondary' },
            { key: 'printedBy', label: 'Printed by', sortable: true },
            { key: 'printedAt', label: 'When', sortable: true, render: j => formatWhen(j.printedAt) },
          ]}
        />
      ) : (
        <EmptyState title="No print jobs" />
      )}
    </AdminPage>
  );
}
