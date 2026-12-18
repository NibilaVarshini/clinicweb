import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, UserPlus } from 'lucide-react';
import { Button, ChipFilter, EmptyState, ErrorState, PageHeader, SearchBar, Spinner } from '../../components/ui';
import DoctorCard from '../../components/DoctorCard';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import doctorService from '../../services/doctorService';
import { PERMISSIONS } from '../../constants/permissions';
import paths from '../../routes/paths';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Available', value: 'available' },
  { label: 'Busy', value: 'busy' },
  { label: 'Off duty', value: 'off' },
  { label: 'Inactive', value: 'inactive' },
];

export default function DoctorListPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const { data, loading, error, reload } = useAsync(() => doctorService.list(), [], { refetchOnFocus: true });

  const doctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter(d => {
      const matches = !q || d.name.toLowerCase().includes(q) || (d.specialization || '').toLowerCase().includes(q);
      if (!matches) return false;
      if (filter === 'all') return true;
      if (filter === 'inactive') return d.status === 'inactive';
      return d.status === 'active' && d.availability === filter;
    });
  }, [data, query, filter]);

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle={data ? `${data.length} on staff` : undefined}
        actions={can(PERMISSIONS.DOCTOR_MANAGE) ? <Button title="Add doctor" icon={UserPlus} to={paths.doctorNew} /> : null}
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchBar value={query} onChange={setQuery} placeholder="Search name or specialisation" className="md:max-w-sm md:flex-1" />
        <ChipFilter options={FILTERS} value={filter} onChange={setFilter} />
      </div>
      {loading && !data ? (
        <Spinner />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : doctors.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map(d => (
            <DoctorCard key={d.id} doctor={d} onClick={() => navigate(paths.doctor(d.id))} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Stethoscope}
          title="No doctors found"
          message="Try a different search or filter."
          actionLabel="Clear"
          onAction={() => {
            setQuery('');
            setFilter('all');
          }}
        />
      )}
    </>
  );
}
