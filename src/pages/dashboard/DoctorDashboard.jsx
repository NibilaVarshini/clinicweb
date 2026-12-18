import { useNavigate } from 'react-router-dom';
import { CalendarDays, CalendarClock, Users, CircleCheckBig, Hourglass } from 'lucide-react';
import { Card, StatCard } from '../../components/ui';
import { BarChart } from '../../components/charts';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import { getDoctorDashboard } from '../../services/dashboardService';
import paths from '../../routes/paths';
import { DashboardFrame, Section } from './parts';

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => getDoctorDashboard(user.doctorId), [user.doctorId], { refetchOnFocus: true });

  // Mobile passes { when } to the Appointments tab; the web list reads it from ?when=.
  const openAppointments = when => navigate(`${paths.appointments}?when=${when}`);

  return (
    <DashboardFrame header={{ subtitle: user.title, previewPhoto: true }} data={data} loading={loading} error={error} reload={reload}>
      {() => {
        const { stats, weekly = [] } = data;
        return (
          <div className="flex flex-col gap-8">
            <div className="grid gap-4 lg:grid-cols-3">
              <button
                type="button"
                onClick={() => openAppointments('today')}
                className="rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-6 text-left text-white shadow-card transition hover:shadow-md">
                <p className="text-sm text-white/80">Today&apos;s schedule</p>
                <p className="mt-1 text-3xl font-bold">
                  {stats.today} appointment{stats.today === 1 ? '' : 's'}
                </p>
                <p className="mt-2 text-sm text-white/85">
                  {stats.pending} pending · {stats.today - stats.pending} done
                </p>
              </button>
              <div className="grid grid-cols-2 gap-3 lg:col-span-2 xl:grid-cols-3">
                <StatCard icon={CalendarDays} label="Today's Appointments" value={stats.today} onClick={() => openAppointments('today')} />
                <StatCard icon={CalendarClock} label="Upcoming Appointments" value={stats.upcoming} color="#2F80ED" tint="#E6F0FD" onClick={() => openAppointments('later')} />
                <StatCard icon={Users} label="Total Patients" value={stats.patients} color="#7B4FCF" tint="#F1E8FD" onClick={() => navigate(paths.patients)} />
                <StatCard icon={CircleCheckBig} label="Completed Consultations" value={stats.completed} color="#22A06B" tint="#E3F6EC" />
                <StatCard icon={Hourglass} label="Pending Consultations today" value={stats.pending} color="#E8A317" tint="#FDF4DF" onClick={() => openAppointments('today')} />
              </div>
            </div>

            <Section title="Your week">
              <Card>
                <p className="mb-3 text-sm text-ink-secondary">Appointments in the last 7 days</p>
                <BarChart data={weekly} height={200} />
              </Card>
            </Section>
          </div>
        );
      }}
    </DashboardFrame>
  );
}
