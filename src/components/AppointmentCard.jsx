import { Clock, Stethoscope, User } from 'lucide-react';
import { Card, StatusBadge } from './ui';
import { dayAndMonth, formatTime } from '../utils/date';

/**
 * Shows an appointment. Pass `patient` and/or `doctor` objects to show names.
 * `footer` renders action buttons under the card body.
 */
export default function AppointmentCard({ appointment, patient, doctor, onClick, footer, className }) {
  const { day, month } = dayAndMonth(appointment.date);
  return (
    <Card onClick={onClick} className={className}>
      <div className="flex items-start gap-3">
        <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-primary-light py-1.5 text-primary-dark">
          <span className="text-lg leading-none font-bold">{day}</span>
          <span className="text-xs font-medium uppercase">{month}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{appointment.reason || 'Appointment'}</p>
          {patient ? <Meta icon={User}>{patient.name}</Meta> : null}
          {doctor ? <Meta icon={Stethoscope}>{doctor.name}</Meta> : null}
          <Meta icon={Clock}>{formatTime(appointment.time)}</Meta>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      {footer ? <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">{footer}</div> : null}
    </Card>
  );
}

function Meta({ icon: Icon, children }) {
  return (
    <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-ink-secondary">
      <Icon className="size-3.5 shrink-0 text-ink-muted" />
      <span className="truncate">{children}</span>
    </p>
  );
}
