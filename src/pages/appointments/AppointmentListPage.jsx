import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarDays, CalendarPlus } from 'lucide-react';
import { Button, ChipFilter, EmptyState, ErrorState, PageHeader, SearchBar, Spinner } from '../../components/ui';
import AppointmentCard from '../../components/AppointmentCard';
import DoctorAppointmentCard from '../../components/DoctorAppointmentCard';
import FilterModal from '../../components/FilterModal';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import appointmentService from '../../services/appointmentService';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import { STATUS_FILTERS } from '../../constants/appointmentStatus';
import { ROLES } from '../../constants/roles';
import { PERMISSIONS } from '../../constants/permissions';
import { formatShortDate, todayISO } from '../../utils/date';
import paths from '../../routes/paths';

const DEFAULT_FILTERS = { when: 'upcoming', doctorId: 'all' };
// Doctors see their whole list; nurses start on today's visits (check-ins to take vitals for).
const defaultFilters = role =>
  role === ROLES.DOCTOR ? { when: 'all', doctorId: 'all' } : role === ROLES.NURSE ? { when: 'today', doctorId: 'all' } : DEFAULT_FILTERS;

const isStaff = role => role === ROLES.ADMIN || role === ROLES.RECEPTIONIST;
/** Roles that read every appointment (GET /appointments) rather than their own. */
const seesAll = role => isStaff(role) || role === ROLES.NURSE;
const patientOf = (data, a) => a.patient || data.patientsById[a.patientId];
const doctorOf = (data, a) => a.doctor || data.doctorsById[a.doctorId];

/**
 * Each role only receives the appointments it is allowed to see: patients and
 * doctors get their own list (scoped by the server from the token), staff get all.
 * Every appointment carries its patient and doctor, so lookups are a fallback.
 */
async function loadAppointments(user) {
  const staff = seesAll(user.role);
  const [appointments, patients, doctors] = await Promise.all([
    staff ? appointmentService.listAll() : appointmentService.listMine(),
    staff ? patientService.list().catch(() => []) : Promise.resolve([]),
    staff ? doctorService.list().catch(() => []) : Promise.resolve([]),
  ]);
  return {
    appointments,
    patientsById: Object.fromEntries(patients.map(p => [p.id, p])),
    doctors,
    doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])),
  };
}

/** Optional ?when=today|upcoming|later|past|all, e.g. from a dashboard card. */
export default function AppointmentListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const whenParam = searchParams.get('when');
  const { user, can } = useAuth();
  const isDoctor = user.role === ROLES.DOCTOR;
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [filters, setFilters] = useState(() => defaultFilters(user.role));
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    if (!whenParam) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a dashboard link picks the date range
    setFilters(prev => ({ ...prev, when: whenParam }));
    setStatus('all');
  }, [whenParam]);

  const { data, loading, error, reload } = useAsync(() => loadAppointments(user), [user.id], { refetchOnFocus: true });

  const showPatient = user.role !== ROLES.PATIENT;
  const showDoctor = user.role !== ROLES.DOCTOR;
  const canFilterDoctor = seesAll(user.role);
  const canBook = can(PERMISSIONS.APPOINTMENT_CREATE);

  const sections = useMemo(() => {
    if (!data) return [];
    const today = todayISO();
    const q = query.trim().toLowerCase();
    let list = data.appointments.filter(a => {
      if (status !== 'all' && a.status !== status) return false;
      if (filters.when === 'today' && a.date !== today) return false;
      if (filters.when === 'upcoming' && a.date < today) return false;
      // Dashboard upcoming count is future dates only, excluding today.
      if (filters.when === 'later' && a.date <= today) return false;
      if (filters.when === 'past' && a.date >= today) return false;
      if (filters.doctorId !== 'all' && String(a.doctorId) !== String(filters.doctorId)) return false;
      if (!q) return true;
      const patient = patientOf(data, a);
      const doctor = doctorOf(data, a);
      return (
        (a.reason || '').toLowerCase().includes(q) ||
        (patient && patient.name.toLowerCase().includes(q)) ||
        (doctor && doctor.name.toLowerCase().includes(q))
      );
    });
    if (filters.when === 'past') list = [...list].reverse();
    const groups = {};
    list.forEach(a => {
      (groups[a.date] = groups[a.date] || []).push(a);
    });
    return Object.keys(groups).map(date => ({
      key: date,
      title: date === today ? `Today · ${formatShortDate(date)}` : formatShortDate(date),
      data: groups[date],
    }));
  }, [data, query, status, filters]);

  const filterDefaults = defaultFilters(user.role);
  const filterActive = filters.when !== filterDefaults.when || filters.doctorId !== filterDefaults.doctorId;

  // Everyone, doctors included, opens the visit: consultation, prescription and the
  // patient's chart sections are there; the full patient record is one click further.
  const openAppointment = item => navigate(paths.appointment(item.id));
  const title = user.role === ROLES.PATIENT ? 'My Appointments' : 'Appointments';

  const filterSections = [
    {
      key: 'when',
      title: 'Date',
      options: [
        { label: 'Upcoming', value: isDoctor ? 'later' : 'upcoming' },
        { label: 'Today', value: 'today' },
        { label: 'Past', value: 'past' },
        { label: 'All', value: 'all' },
      ],
    },
  ];
  if (canFilterDoctor && data) {
    filterSections.push({
      key: 'doctorId',
      title: 'Doctor',
      options: [{ label: 'All doctors', value: 'all' }, ...data.doctors.map(d => ({ label: d.name, value: d.id }))],
    });
  }

  const resetFilters = () => {
    setQuery('');
    setStatus('all');
    setFilters({ ...filterDefaults, when: 'all' });
  };

  return (
    <>
      <PageHeader
        title={title}
        subtitle={data ? `${data.appointments.length} in total` : undefined}
        actions={canBook ? <Button title="Book appointment" icon={CalendarPlus} to={paths.appointmentNew()} /> : null}
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBar
          className="lg:max-w-md lg:flex-1"
          value={query}
          onChange={setQuery}
          placeholder={showPatient ? 'Search patient, doctor or reason' : 'Search doctor or reason'}
          onFilterClick={() => setFilterOpen(true)}
          filterActive={filterActive}
        />
        <ChipFilter options={STATUS_FILTERS} value={status} onChange={setStatus} />
      </div>

      {loading && !data ? (
        <Spinner />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : sections.length ? (
        <div className="flex flex-col gap-6">
          {sections.map(section => (
            <section key={section.key}>
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-ink-muted uppercase">{section.title}</h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {section.data.map(item =>
                  isDoctor ? (
                    <DoctorAppointmentCard key={item.id} appointment={item} patient={patientOf(data, item)} onClick={() => openAppointment(item)} />
                  ) : (
                    <AppointmentCard
                      key={item.id}
                      appointment={item}
                      patient={showPatient ? patientOf(data, item) : undefined}
                      doctor={showDoctor ? doctorOf(data, item) : undefined}
                      onClick={() => openAppointment(item)}
                    />
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      ) : user.role === ROLES.PATIENT && !data.appointments.length ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments yet"
          message="Book a visit with one of our doctors."
          actionLabel={canBook ? 'Book appointment' : undefined}
          onAction={canBook ? () => navigate(paths.appointmentNew()) : undefined}
        />
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No appointments found"
          message="Try another status, date range or search."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      )}

      <FilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        values={filters}
        defaults={filterDefaults}
        onApply={setFilters}
        sections={filterSections}
      />
    </>
  );
}
