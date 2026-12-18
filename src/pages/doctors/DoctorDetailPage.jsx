import { BadgeCheck, Briefcase, CalendarDays, Clock, IndianRupee, Mail, Pencil, Phone, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Button, Card, EmptyState, ErrorState, InfoRow, PageHeader, SectionHeader, Spinner, StatusBadge, cx } from '../../components/ui';
import AppointmentCard from '../../components/AppointmentCard';
import useAuth from '../../hooks/useAuth';
import useDetail from '../../hooks/useDetail';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import patientService from '../../services/patientService';
import { PERMISSIONS, canEditSchedule } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { todayISO } from '../../utils/date';
import { DAY_SHORT, WEEK_ORDER, emptyWeek, isWorkingDay, summarizeDay } from '../../utils/schedule';
import paths from '../../routes/paths';

export default function DoctorDetailPage() {
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const showSchedule = user.role !== ROLES.PATIENT;

  const { data, loading, error, reload } = useDetail(async id => {
    const [doctor, week, appointments, patients] = await Promise.all([
      doctorService.get(id),
      // A missing schedule (e.g. 404 for an inactive doctor) must not block the page.
      doctorService.getSchedule(id).catch(() => emptyWeek()),
      showSchedule ? appointmentService.listByDoctor(id) : Promise.resolve([]),
      showSchedule ? patientService.list() : Promise.resolve([]),
    ]);
    const today = todayISO();
    return {
      doctor,
      week,
      todays: appointments.filter(a => a.date === today && a.status !== 'cancelled'),
      patientsById: Object.fromEntries(patients.map(p => [p.id, p])),
    };
  });

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Doctor" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Doctor" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const { doctor, week, todays, patientsById } = data;
  const workingDays = WEEK_ORDER.filter(d => isWorkingDay(week[d]));

  return (
    <>
      <PageHeader
        title={doctor.name}
        subtitle={doctor.specialization}
        back
        actions={
          <>
            {doctor.phone ? (
              <a
                href={`tel:${doctor.phone.replace(/\s/g, '')}`}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-alt">
                <Phone className="size-4" /> Call
              </a>
            ) : null}
            {can(PERMISSIONS.DOCTOR_MANAGE) ? <Button icon={Pencil} title="Edit" to={paths.doctorEdit(doctor.id)} /> : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col items-center gap-2 py-6 text-center">
            <Avatar name={doctor.name} uri={doctor.profileImage} size={88} />
            <p className="mt-1 text-lg font-bold">{doctor.name}</p>
            <p className="text-sm text-primary">{doctor.specialization}</p>
            <div className="mt-1 flex items-center gap-3">
              <StatusBadge status={doctor.status === 'inactive' ? 'inactive' : doctor.availability} />
              <span className="inline-flex items-center gap-1 text-sm font-semibold">
                <Star className="size-4 fill-warning text-warning" /> {doctor.rating}
              </span>
            </div>
          </Card>

          <div>
            <SectionHeader title="Details" />
            <Card>
              <InfoRow icon={BadgeCheck} label="Qualification" value={doctor.qualification} />
              <InfoRow icon={Briefcase} label="Experience" value={`${doctor.experienceYears} years`} />
              <InfoRow icon={IndianRupee} label="Consultation fee" value={`₹${doctor.consultationFee}`} />
              <InfoRow icon={Phone} label="Phone" value={doctor.phone} />
              <InfoRow icon={Mail} label="Email" value={doctor.email} last />
            </Card>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <div>
            <SectionHeader
              title="Weekly schedule"
              actionLabel={canEditSchedule(user, can, doctor.id) ? 'Edit' : undefined}
              onAction={() => navigate(paths.doctorSchedule(doctor.id), { state: { name: doctor.name } })}
            />
            <Card>
              <div className="mb-3 flex flex-wrap gap-2">
                {WEEK_ORDER.map(d => {
                  const on = isWorkingDay(week[d]);
                  return (
                    <span
                      key={d}
                      className={cx(
                        'inline-flex h-9 w-12 items-center justify-center rounded-lg text-sm font-semibold',
                        on ? 'bg-primary text-white' : 'bg-surface-alt text-ink-muted',
                      )}>
                      {DAY_SHORT[d]}
                    </span>
                  );
                })}
              </div>
              {workingDays.length ? (
                workingDays.map(d => (
                  <div key={d} className="flex items-center gap-3 border-t border-border py-2 text-sm">
                    <Clock className="size-4 text-primary" />
                    <span className="w-10 font-semibold">{DAY_SHORT[d]}</span>
                    <span className="text-ink-secondary">{summarizeDay(week[d])}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-muted">No working hours set yet.</p>
              )}
            </Card>
          </div>

          {showSchedule ? (
            <div>
              <SectionHeader title={`Today's appointments (${todays.length})`} />
              {todays.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {todays.map(a => (
                    <AppointmentCard key={a.id} appointment={a} patient={patientsById[a.patientId]} onClick={() => navigate(paths.appointment(a.id))} />
                  ))}
                </div>
              ) : (
                <Card>
                  <EmptyState icon={CalendarDays} title="No appointments today" className="py-6" />
                </Card>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
