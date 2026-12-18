import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, IndianRupee, Wallet, Package, Receipt, Users, Stethoscope, Printer, QrCode, Banknote, TriangleAlert, IdCard } from 'lucide-react';
import { Button, EmptyState, StatCard } from '../../components/ui';
import AppointmentCard from '../../components/AppointmentCard';
import useAsync from '../../hooks/useAsync';
import { getAdminDashboard } from '../../services/dashboardService';
import { getAdminOpsDashboard } from '../../services/adminApi';
import { rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { DashboardFrame, Section } from './parts';

const C = {
  primary: ['#0E9F9A', '#D7F2EF'],
  info: ['#2F80ED', '#E6F0FD'],
  success: ['#22A06B', '#E3F6EC'],
  danger: ['#E5484D', '#FDECEC'],
  warning: ['#E8A317', '#FDF4DF'],
  violet: ['#7B4FCF', '#F1E8FD'],
};

async function loadAdminHome() {
  const [dashboard, ops] = await Promise.all([getAdminDashboard(), getAdminOpsDashboard()]);
  return { dashboard, ops };
}

function Shortcut({ icon: Icon, label, sub, tone, to }) {
  const [color, tint] = C[tone];
  return (
    <Link
      to={to}
      className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-card transition hover:border-primary/40 hover:shadow-md">
      <span className="w-fit rounded-lg p-2" style={{ backgroundColor: tint, color }}>
        <Icon className="size-5" />
      </span>
      <span className="truncate font-semibold">{label}</span>
      {sub ? <span className="line-clamp-2 text-xs text-ink-muted">{sub}</span> : null}
    </Link>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(loadAdminHome, [], { refetchOnFocus: true });

  return (
    <DashboardFrame header={{ subtitle: 'Clinic operations · Admin' }} data={data} loading={loading} error={error} reload={reload}>
      {() => {
        const { dashboard, ops } = data;
        const { stats, todayAppointmentsList = [], patients = [], doctors = [] } = dashboard;
        const patientsById = Object.fromEntries(patients.map(p => [p.id, p]));
        const doctorsById = Object.fromEntries(doctors.map(d => [d.id, d]));
        const collection = ops.todayCollectionUpi + ops.todayCollectionCash;

        const modules = [
          { icon: IndianRupee, label: 'Payments', sub: 'Detailed ledger', tone: 'primary', to: paths.admin.payments },
          { icon: Receipt, label: 'Reports', sub: 'Income & logs', tone: 'info', to: paths.admin.reports },
          { icon: Package, label: 'Assets', sub: `${ops.assetCount || 0} items`, tone: 'success', to: paths.admin.assets },
          { icon: Receipt, label: 'Expenses', sub: 'Clinic costs', tone: 'danger', to: paths.admin.expenses },
          { icon: Stethoscope, label: 'Doctors', sub: `${stats.doctors} on roster`, tone: 'info', to: paths.doctors },
          { icon: Users, label: 'Total patients', sub: `${stats.patients} registered`, tone: 'primary', to: paths.admin.patients },
          { icon: IdCard, label: 'Employees', sub: `${ops.employeeCount || 0} staff records`, tone: 'violet', to: paths.admin.employees },
          { icon: Printer, label: 'Printouts', sub: 'Template, bills & history', tone: 'warning', to: paths.admin.printouts },
          { icon: CalendarDays, label: 'Appointments', sub: `${stats.todayAppointments} today`, tone: 'warning', to: paths.appointments },
          { icon: Wallet, label: 'Pending dues', sub: rupees(ops.duesPendingTotal), tone: 'danger', to: paths.admin.dues },
        ];

        return (
          <div className="flex flex-col gap-8">
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-6 text-white shadow-card lg:col-span-1">
                <div>
                  <p className="text-sm text-white/80">Today’s collection</p>
                  <p className="mt-1 text-3xl font-bold">{rupees(collection)}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-sm">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                      <QrCode className="size-4" /> UPI {rupees(ops.todayCollectionUpi)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                      <Banknote className="size-4" /> Cash {rupees(ops.todayCollectionCash)}
                    </span>
                  </div>
                </div>
                <Button title="Open payments" variant="outline" size="sm" className="w-fit border-white/30 bg-white/90" to={paths.admin.payments} />
              </div>
              <div className="grid grid-cols-2 gap-3 lg:col-span-2">
                <StatCard icon={CalendarDays} label="Appointments today" value={ops.todayAppointments} color={C.warning[0]} tint={C.warning[1]} onClick={() => navigate(paths.appointments)} />
                <StatCard icon={Wallet} label="Dues pending" value={rupees(ops.duesPendingTotal)} color={C.danger[0]} tint={C.danger[1]} onClick={() => navigate(paths.admin.dues)} />
                <StatCard icon={TriangleAlert} label="Maintenance due" value={ops.maintenanceDueThisWeek ?? 0} color={C.warning[0]} tint={C.warning[1]} onClick={() => navigate(paths.admin.assets)} />
                <StatCard icon={Receipt} label="Expenses MTD" value={rupees(ops.monthExpenses || 0)} color={C.info[0]} tint={C.info[1]} onClick={() => navigate(paths.admin.expenses)} />
              </div>
            </div>

            <div className="grid gap-8 xl:grid-cols-5">
              <Section
                className="xl:col-span-3"
                title="Today’s appointments"
                action={
                  <Link to={paths.appointments} className="text-sm font-medium text-primary hover:underline">
                    See all
                  </Link>
                }>
                {todayAppointmentsList.length ? (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    {todayAppointmentsList.map(a => (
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
                  <EmptyState title="No appointments today" message="New bookings will show up here." />
                )}
              </Section>

              <Section className="xl:col-span-2" title="Quick modules">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2">
                  {modules.map(m => (
                    <Shortcut key={m.label} {...m} />
                  ))}
                </div>
              </Section>
            </div>
          </div>
        );
      }}
    </DashboardFrame>
  );
}
