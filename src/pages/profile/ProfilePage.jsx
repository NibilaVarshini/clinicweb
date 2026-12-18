import { useNavigate } from 'react-router-dom';
import { Mail, Phone, BadgeCheck, Droplet, Calendar, MapPin, HeartPulse, Clock, Briefcase, LogOut, UserRound, Pencil } from 'lucide-react';
import { Avatar, Button, Card, ErrorState, InfoRow, PageHeader, Spinner } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService, { receptionistService } from '../../services/doctorService';
import { ROLES, ROLE_LABELS } from '../../constants/roles';
import { ageFromDOB, formatDate } from '../../utils/date';
import { DAY_LONG, WEEK_ORDER, emptyWeek, isWorkingDay, summarizeDay } from '../../utils/schedule';
import paths from '../../routes/paths';

async function loadRoleRecord(user) {
  if (user.role === ROLES.PATIENT) return patientService.getMe();
  if (user.role === ROLES.DOCTOR) {
    const [doctor, week] = await Promise.all([
      doctorService.get(user.doctorId),
      // A missing schedule must not block the profile.
      doctorService.getSchedule(user.doctorId).catch(() => emptyWeek()),
    ]);
    return { ...doctor, week };
  }
  if (user.role === ROLES.RECEPTIONIST) return receptionistService.get(user.receptionistId);
  return null;
}

function Block({ title, children }) {
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <Card className="py-1">{children}</Card>
    </section>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const { data: record, loading, error, reload } = useAsync(() => loadRoleRecord(user), [user.id]);

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'You will need to sign in again to access your account.',
      confirmText: 'Log out',
      destructive: true,
    });
    if (!ok) return;
    await logout();
    toast.info('You have been logged out');
    navigate(paths.login, { replace: true });
  };

  const workingDays = record?.week ? WEEK_ORDER.filter(d => isWorkingDay(record.week[d])) : [];
  const registration = user.registrationNumber || record?.registrationNumber;

  return (
    <>
      <PageHeader title="My Profile" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col items-center gap-2 py-8 text-center">
            <Avatar name={user.name} uri={user.profileImage || user.profile_image} size={96} />
            <p className="mt-2 text-lg font-bold">{user.name}</p>
            {user.title ? <p className="text-sm text-ink-secondary">{user.title}</p> : null}
            <span className="rounded-full bg-primary-light px-3 py-0.5 text-xs font-semibold text-primary-dark">{ROLE_LABELS[user.role]}</span>
            <Button className="mt-3" title="Edit profile" icon={Pencil} variant="soft" size="sm" to={paths.profileEdit} />
          </Card>
          <Button title="Log out" icon={LogOut} variant="danger-soft" block onClick={handleLogout} />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Block title="Contact">
            <InfoRow icon={Mail} label="Email" value={user.email} />
            <InfoRow icon={Phone} label="Phone" value={user.phone} last />
          </Block>

          {loading && !record && user.role !== ROLES.ADMIN ? <Spinner /> : error && !record ? <ErrorState message={error} onRetry={reload} /> : null}

          {record && user.role === ROLES.PATIENT ? (
            <>
              <Block title="Personal details">
                <InfoRow icon={BadgeCheck} label="Patient ID" value={record.patientCode} />
                <InfoRow icon={UserRound} label="Gender / Age" value={`${record.gender}, ${ageFromDOB(record.dob)} yrs`} />
                <InfoRow icon={Calendar} label="Date of birth" value={formatDate(record.dob)} />
                <InfoRow icon={Droplet} label="Blood group" value={record.bloodGroup} />
                <InfoRow icon={MapPin} label="Address" value={record.address} last />
              </Block>
              <Block title="Medical">
                <InfoRow icon={HeartPulse} label="Condition" value={record.condition} />
                <InfoRow label="Allergies" value={record.allergies?.length ? record.allergies.join(', ') : 'None'} last />
              </Block>
              <Block title="Emergency contact">
                <InfoRow
                  label="Name"
                  value={record.emergencyContact?.name ? `${record.emergencyContact.name} (${record.emergencyContact.relation})` : null}
                />
                <InfoRow label="Phone" value={record.emergencyContact?.phone} last />
              </Block>
            </>
          ) : null}

          {record && user.role === ROLES.DOCTOR ? (
            <>
              <Block title="Professional details">
                <InfoRow icon={Briefcase} label="Specialisation" value={user.specialization || record.specialization} />
                <InfoRow icon={BadgeCheck} label="Qualification" value={user.qualification || record.qualification} />
                <InfoRow label="Experience" value={`${user.experienceYears ?? record.experienceYears} years`} last={!registration} />
                {registration ? <InfoRow label="Registration" value={registration} last /> : null}
              </Block>
              <Block title="Weekly schedule">
                {workingDays.length ? (
                  workingDays.map((d, i) => (
                    <InfoRow key={d} icon={Clock} label={DAY_LONG[d]} value={summarizeDay(record.week[d])} last={i === workingDays.length - 1} />
                  ))
                ) : (
                  <InfoRow icon={Clock} label="Working hours" value="No working hours set yet" last />
                )}
              </Block>
            </>
          ) : null}

          {record && user.role === ROLES.RECEPTIONIST ? (
            <Block title="Work details">
              <InfoRow icon={Clock} label="Shift" value={record.shift} />
              <InfoRow icon={Calendar} label="Joined" value={formatDate(record.joinedOn)} last />
            </Block>
          ) : null}
        </div>
      </div>
    </>
  );
}
