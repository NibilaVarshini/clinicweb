import { CalendarDays, Clock } from 'lucide-react';
import { Card, StatusBadge } from './ui';
import { formatDate, formatTime } from '../utils/date';

/** Doctor appointment card: "Patient - Issue", then date and timing. */
export default function DoctorAppointmentCard({ appointment, patient, onClick, className }) {
  const name = patient?.name || 'Patient';
  const issue = appointment.reason || 'Appointment';
  const timeLabel = appointment.endTime
    ? `${formatTime(appointment.time)} – ${formatTime(appointment.endTime)}`
    : formatTime(appointment.time);

  return (
    <Card onClick={onClick} className={className}>
      <div className="flex items-start justify-between gap-2">
        <p className="line-clamp-2 font-semibold">
          {name} - {issue}
        </p>
        <StatusBadge status={appointment.status} />
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-secondary">
        <CalendarDays className="size-3.5 text-ink-muted" /> {formatDate(appointment.date)}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary">
        <Clock className="size-3.5 text-ink-muted" /> {timeLabel}
      </p>
    </Card>
  );
}
