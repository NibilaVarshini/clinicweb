import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, ChevronRight } from 'lucide-react';
import { Avatar, Button, DataTable, EmptyState, ErrorState, PageHeader, SearchBar, Spinner } from '../../components/ui';
import FilterModal from '../../components/FilterModal';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import patientService from '../../services/patientService';
import { ROLES } from '../../constants/roles';
import { PERMISSIONS } from '../../constants/permissions';
import { ageFromDOB, formatDate } from '../../utils/date';
import paths from '../../routes/paths';

const DEFAULT_FILTERS = { gender: 'all', sort: 'recent' };

const FILTER_SECTIONS = [
  {
    key: 'gender',
    title: 'Gender',
    options: [
      { label: 'All', value: 'all' },
      { label: 'Male', value: 'Male' },
      { label: 'Female', value: 'Female' },
      { label: 'Other', value: 'Other' },
    ],
  },
  {
    key: 'sort',
    title: 'Sort by',
    options: [
      { label: 'Recently registered', value: 'recent' },
      { label: 'Name (A–Z)', value: 'name' },
    ],
  },
];

/** Admin & receptionist see every patient; a doctor gets only their own patients (scoped by the server). */
export default function PatientListPage() {
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const closeFilters = useCallback(() => setFilterOpen(false), []);
  const { data, loading, error, reload } = useAsync(() => patientService.list(), [user.id], { refetchOnFocus: true });

  const patients = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = (data || []).filter(
      p =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.patientCode || '').toLowerCase().includes(q) ||
        (p.phone || '').replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
        (p.condition || '').toLowerCase().includes(q),
    );
    if (filters.gender !== 'all') list = list.filter(p => p.gender === filters.gender);
    return [...list].sort((a, b) =>
      filters.sort === 'name' ? a.name.localeCompare(b.name) : String(b.registeredOn || '').localeCompare(String(a.registeredOn || '')),
    );
  }, [data, query, filters]);

  const filterActive = filters.gender !== DEFAULT_FILTERS.gender || filters.sort !== DEFAULT_FILTERS.sort;
  const searching = !!query || filterActive;
  const title = user.role === ROLES.DOCTOR ? 'My Patients' : 'Patients';

  const columns = [
    {
      key: 'name',
      label: 'Patient',
      render: p => (
        <div className="flex items-center gap-3">
          <Avatar name={p.name} uri={p.profileImage} size={36} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.name}</p>
            <p className="text-xs text-ink-muted">{p.patientCode}</p>
          </div>
        </div>
      ),
    },
    { key: 'gender', label: 'Gender / Age', render: p => `${p.gender || '—'}, ${ageFromDOB(p.dob)} yrs` },
    { key: 'phone', label: 'Phone', className: 'whitespace-nowrap' },
    { key: 'condition', label: 'Condition', render: p => p.condition || '—' },
    { key: 'registeredOn', label: 'Registered', render: p => (p.registeredOn ? formatDate(p.registeredOn) : '—') },
    { key: 'go', label: '', align: 'right', render: () => <ChevronRight className="ml-auto size-4 text-ink-muted" /> },
  ];

  return (
    <>
      <PageHeader
        title={title}
        subtitle={data ? `${data.length} total` : undefined}
        actions={can(PERMISSIONS.PATIENT_CREATE) ? <Button title="Add patient" icon={UserPlus} to={paths.patientNew} /> : null}
      />
      <SearchBar
        className="mb-4"
        value={query}
        onChange={setQuery}
        placeholder="Search name, ID, phone or condition"
        onFilterClick={() => setFilterOpen(true)}
        filterActive={filterActive}
      />

      {loading && !data ? (
        <Spinner />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : patients.length ? (
        <DataTable columns={columns} rows={patients} onRowClick={p => navigate(paths.patient(p.id))} pageSize={20} />
      ) : (
        <EmptyState
          icon={Users}
          title={searching ? 'No matching patients' : 'No patients yet'}
          message={searching ? 'Try a different search or clear the filters.' : undefined}
          actionLabel={searching ? 'Clear search' : undefined}
          onAction={() => {
            setQuery('');
            setFilters(DEFAULT_FILTERS);
          }}
        />
      )}

      <FilterModal
        open={filterOpen}
        onClose={closeFilters}
        values={filters}
        defaults={DEFAULT_FILTERS}
        onApply={setFilters}
        sections={FILTER_SECTIONS}
      />
    </>
  );
}
