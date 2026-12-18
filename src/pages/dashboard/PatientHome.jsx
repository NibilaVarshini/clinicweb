import { Link, useNavigate } from 'react-router-dom';
import { CalendarClock, ClipboardList, Pill, CalendarHeart, Dumbbell } from 'lucide-react';
import { Card, EmptyState } from '../../components/ui';
import AppointmentCard from '../../components/AppointmentCard';
import PrescriptionCard from '../../components/PrescriptionCard';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import { PERMISSIONS } from '../../constants/permissions';
import { getPatientDashboard } from '../../services/dashboardService';
import { CLINIC } from '../../config/config';
import { formatDate } from '../../utils/date';
import paths from '../../routes/paths';
import { DashboardFrame, Section } from './parts';

function InfoTile({ icon: Icon, label, value, sub, color, tint }) {
  return (
    <Card className="flex flex-col gap-1.5">
      <span className="w-fit rounded-lg p-2" style={{ backgroundColor: tint, color }}>
        <Icon className="size-4.5" />
      </span>
      <span className="text-xs text-ink-muted">{label}</span>
      <span className="line-clamp-2 font-semibold">{value}</span>
      {sub ? <span className="truncate text-xs text-ink-secondary">{sub}</span> : null}
    </Card>
  );
}

const linkClass = 'text-sm font-medium text-primary hover:underline';

export default function PatientHome() {
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const canBook = can(PERMISSIONS.APPOINTMENT_CREATE);
  const { data, loading, error, reload } = useAsync(() => getPatientDashboard(user.patientId), [user.patientId], { refetchOnFocus: true });

  return (
    <DashboardFrame header={{ subtitle: 'How are you feeling today?' }} data={data} loading={loading} error={error} reload={reload}>
      {() => {
        const { nextAppointment, lastConsultation, recentPrescription, activePlan, nextFollowUp } = data;
        const doctorsById = Object.fromEntries((data.doctors || []).map(d => [d.id, d]));
        const progress = activePlan?.totalSessions ? activePlan.completedSessions / activePlan.totalSessions : 0;

        return (
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-6 text-white shadow-card lg:col-span-2">
              {activePlan ? (
                <>
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-white/20 p-2.5">
                      <Dumbbell className="size-6" />
                    </span>
                    <div>
                      <p className="text-sm text-white/80">Active treatment plan</p>
                      <p className="text-lg font-bold">{activePlan.title}</p>
                    </div>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full rounded-full bg-white" style={{ width: `${progress * 100}%` }} />
                  </div>
                  <p className="mt-2 text-sm text-white/85">
                    {activePlan.completedSessions} of {activePlan.totalSessions} sessions · {activePlan.frequency}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-bold">Welcome to {CLINIC.name}</p>
                  <p className="mt-1 text-sm text-white/85">Your treatment plan will appear here after your first consultation.</p>
                </>
              )}
            </div>

            <Section
              title="Upcoming appointment"
              action={
                <Link to={paths.appointments} className={linkClass}>
                  View all
                </Link>
              }>
              {nextAppointment ? (
                <AppointmentCard
                  appointment={nextAppointment}
                  doctor={nextAppointment.doctor || doctorsById[nextAppointment.doctorId]}
                  onClick={() => navigate(paths.appointment(nextAppointment.id))}
                />
              ) : (
                <Card>
                  <EmptyState
                    className="py-6"
                    icon={CalendarClock}
                    title="No upcoming appointments"
                    message={canBook ? 'Book your next visit in a few clicks.' : 'Call the clinic to book your next visit.'}
                    actionLabel={canBook ? 'Book appointment' : undefined}
                    onAction={canBook ? () => navigate(paths.appointmentNew()) : undefined}
                  />
                </Card>
              )}
            </Section>

            <Section title="At a glance">
              <div className="grid grid-cols-2 gap-3">
                <InfoTile
                  icon={ClipboardList}
                  label="Last consultation"
                  value={lastConsultation ? formatDate(lastConsultation.date) : 'None yet'}
                  sub={lastConsultation?.diagnosis}
                  color="#2F80ED"
                  tint="#E6F0FD"
                />
                <InfoTile
                  icon={CalendarHeart}
                  label="Next follow-up"
                  value={nextFollowUp ? formatDate(nextFollowUp) : 'Not scheduled'}
                  sub={activePlan ? doctorsById[activePlan.doctorId]?.name : undefined}
                  color="#E8A317"
                  tint="#FDF4DF"
                />
              </div>
            </Section>

            <Section
              title="Recent prescription"
              action={
                <Link to={paths.prescriptions} className={linkClass}>
                  History
                </Link>
              }>
              {recentPrescription ? (
                <PrescriptionCard
                  prescription={recentPrescription}
                  doctor={doctorsById[recentPrescription.doctorId]}
                  onClick={() => navigate(paths.prescription(recentPrescription.id))}
                />
              ) : (
                <Card>
                  <EmptyState className="py-6" icon={Pill} title="No prescriptions yet" />
                </Card>
              )}
            </Section>

            {activePlan?.exercises?.length ? (
              <Section title="Today's exercises">
                <Card padded={false}>
                  <ul className="divide-y divide-border">
                    {activePlan.exercises.map(ex => (
                      <li key={ex.exerciseId} className="flex items-center gap-3 px-4 py-3">
                        <span className="rounded-lg bg-primary-light p-2 text-primary">
                          <Dumbbell className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{ex.name}</p>
                          <p className="text-sm text-ink-secondary">
                            {ex.reps}
                            {ex.instructions ? ` · ${ex.instructions}` : ''}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </Section>
            ) : null}
          </div>
        );
      }}
    </DashboardFrame>
  );
}
