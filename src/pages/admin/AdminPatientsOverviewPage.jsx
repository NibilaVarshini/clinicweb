import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Plus, Users, Wallet } from 'lucide-react';
import { Button, DataTable, EmptyState, SearchBar, SectionHeader, StatCard, StatGrid, StatusBadge } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import { listPatientOverview } from '../../services/adminApi';
import { rupees } from '../../utils/format';
import { formatDate } from '../../utils/date';
import paths from '../../routes/paths';
import { AdminPage } from './adminParts';

export default function AdminPatientsOverviewPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listPatientOverview);
  const [query, setQuery] = useState('');

  const patients = useMemo(() => {
    const list = data?.patients || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || String(p.phone).includes(q));
  }, [data, query]);

  const stats = data?.stats;

  return (
    <AdminPage
      title="Patient records"
      subtitle="Admin summary"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={<Button icon={Plus} title="Add patient" to={paths.patientNew} />}>
      {stats ? (
        <StatGrid className="mb-6">
          <StatCard icon={Users} label="Patients" value={stats.total} />
          <StatCard icon={Activity} label="Active treatments" value={stats.activeTreatments} color="#2F80ED" tint="#E6F0FD" />
          <StatCard icon={Wallet} label="With dues" value={stats.withDues} color="#E8A317" tint="#FDF4DF" />
          <StatCard icon={Wallet} label="Dues total" value={rupees(stats.duesTotal)} color="#E5484D" tint="#FDECEC" />
        </StatGrid>
      ) : null}

      <SectionHeader title="All patients" />
      <SearchBar className="mb-3 max-w-md" value={query} onChange={setQuery} placeholder="Search name, code, phone" />
      {patients.length ? (
        <DataTable
          rows={patients}
          pageSize={20}
          onRowClick={p => navigate(paths.admin.patient(p.id))}
          columns={[
            { key: 'name', label: 'Patient', sortable: true, className: 'font-medium' },
            { key: 'code', label: 'Code', sortable: true },
            { key: 'phone', label: 'Phone' },
            { key: 'lastVisit', label: 'Last visit', sortable: true, render: p => (p.lastVisit ? formatDate(p.lastVisit) : '—') },
            { key: 'treatmentLabel', label: 'Treatment', className: 'text-ink-secondary' },
            {
              key: 'dues',
              label: 'Dues',
              align: 'right',
              sortable: true,
              sortValue: p => Number(p.dues || 0),
              render: p => (p.dues > 0 ? <span className="font-semibold text-danger">{rupees(p.dues)}</span> : '—'),
            },
            {
              key: 'status',
              label: 'Status',
              sortable: true,
              render: p =>
                p.status === 'active' ? (
                  <StatusBadge label="Active" color="#22A06B" bg="#E3F6EC" />
                ) : (
                  <StatusBadge label="Inactive" color="#4A5B70" bg="#F1F5F8" />
                ),
            },
          ]}
        />
      ) : (
        <EmptyState title="No matches" />
      )}
    </AdminPage>
  );
}
