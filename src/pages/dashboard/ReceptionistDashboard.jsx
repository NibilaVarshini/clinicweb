import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Armchair, CalendarCheck, CircleCheckBig, CircleX, Stethoscope } from 'lucide-react';
import { Avatar, EmptyState, StatCard, StatusBadge } from '../../components/ui';
import AppointmentCard from '../../components/AppointmentCard';
import QuickActions from '../../components/QuickActions';
import useAsync from '../../hooks/useAsync';
import { getReceptionistDashboard } from '../../services/dashboardService';
import paths from '../../routes/paths';
import { DashboardFrame, Section } from './parts';

export default function ReceptionistDashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(getReceptionistDashboard, [], { refetchOnFocus: true });

  return (
    <DashboardFrame header={{ subtitle: 'Front desk', actions: <QuickActions /> }} data={data} loading={loading} error={error} reload={reload}>
      {() => {
        const { stats, todays = [], doctors = [], patients = [] } = data;
        const patientsById = Object.fromEntries(patients.map(p => [p.id, p]));
        const doctorsById = Object.fromEntries(doctors.map(d => [d.id, d]));
        const queue = todays.filter(a => ['waiting', 'confirmed', 'pending'].includes(a.status));

        return (
          <div className="flex flex-col gap-8">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <StatCard icon={CalendarDays} label="Today" value={stats.today} onClick={() => navigate(paths.appointments)} />
              <StatCard icon={Armchair} label="Waiting" value={stats.waiting} color="#0A7C78" tint="#E6F7F2" />
              <StatCard icon={CalendarCheck} label="Confirmed" value={stats.confirmed} color="#2F80ED" tint="#E6F0FD" />
              <StatCard icon={CircleCheckBig} label="Completed" value={stats.completed} color="#22A06B" tint="#E3F6EC" />
              <StatCard icon={CircleX} label="Cancelled" value={stats.cancelled} color="#E5484D" tint="#FDECEC" />
              <StatCard icon={Stethoscope} label="Doctors available" value={stats.availableDoctors} color="#7B4FCF" tint="#F1E8FD" />
            </div>

            <Section title="Doctor availability">
              {doctors.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                  {doctors.map(d => (
                    <Link
                      key={d.id}
                      to={paths.doctor(d.id)}
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-surface p-4 text-center shadow-card transition hover:border-primary/40">
                      <Avatar name={d.name} uri={d.profileImage} size={44} />
                      <span className="w-full truncate text-sm font-semibold">{d.name}</span>
                      <span className="w-full truncate text-xs text-ink-muted">{(d.specialization || '').split(' ')[0]}</span>
                      <StatusBadge status={d.availability} />
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState icon={Stethoscope} title="No doctors yet" />
              )}
            </Section>

            <Section
              title="Today's queue"
              action={
                <Link to={paths.appointments} className="text-sm font-medium text-primary hover:underline">
                  All appointments
                </Link>
              }>
              {queue.length ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {queue.map(a => (
                    <AppointmentCard
                      key={a.id}
                      appointment={a}
                      patient={patientsById[a.patientId]}
                      doctor={doctorsById[a.doctorId]}
                      onClick={() => navigate(paths.appointment(a.id))}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState icon={Armchair} title="Queue is clear" message="No patients are waiting right now." />
              )}
            </Section>
          </div>
        );
      }}
    </DashboardFrame>
  );
}
