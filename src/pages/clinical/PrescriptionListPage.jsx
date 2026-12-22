import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pill } from 'lucide-react';
import { EmptyState, ErrorState, PageHeader, SearchBar, Spinner } from '../../components/ui';
import PrescriptionCard from '../../components/PrescriptionCard';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import prescriptionService from '../../services/prescriptionService';
import doctorService from '../../services/doctorService';
import patientService from '../../services/patientService';
import { ROLES } from '../../constants/roles';
import paths from '../../routes/paths';

/**
 * Patients see only their own prescriptions (the server scopes the list to the
 * signed-in patient, so no patient filter is sent); doctors see the ones they wrote.
 */
async function loadPrescriptions(user) {
  const [prescriptions, doctors, patients] = await Promise.all([
    user.role === ROLES.PATIENT
      ? prescriptionService.list()
      : user.role === ROLES.DOCTOR
        ? prescriptionService.listByDoctor(user.doctorId)
        : prescriptionService.list(),
    doctorService.list(),
    user.role === ROLES.PATIENT ? Promise.resolve([]) : patientService.list(),
  ]);
  return {
    prescriptions,
    doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])),
    patientsById: Object.fromEntries(patients.map(p => [p.id, p])),
  };
}

export default function PrescriptionListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useAsync(() => loadPrescriptions(user), [user.id], { refetchOnFocus: true });
  const isPatient = user.role === ROLES.PATIENT;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.prescriptions || []).filter(
      rx =>
        !q ||
        rx.items.some(i => i.name.toLowerCase().includes(q)) ||
        (data.doctorsById[rx.doctorId]?.name || '').toLowerCase().includes(q) ||
        (data.patientsById[rx.patientId]?.name || '').toLowerCase().includes(q),
    );
  }, [data, query]);

  return (
    <>
      <PageHeader title={isPatient ? 'My Prescriptions' : 'Prescriptions'} />
      <SearchBar className="mb-4 max-w-md" value={query} onChange={setQuery} placeholder="Search medicine or doctor" />
      {loading && !data ? (
        <Spinner />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map(item => (
            <PrescriptionCard
              key={item.id}
              prescription={item}
              doctor={data.doctorsById[item.doctorId]}
              patient={isPatient ? undefined : data.patientsById[item.patientId]}
              onClick={() => navigate(paths.prescription(item.id))}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Pill}
          title={query ? 'No matching prescriptions' : 'No prescriptions yet'}
          message={query ? undefined : 'Prescriptions from your consultations will appear here.'}
          actionLabel={query ? 'Clear search' : undefined}
          onAction={() => setQuery('')}
        />
      )}
    </>
  );
}
