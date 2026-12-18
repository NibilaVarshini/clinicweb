import { Clock, Star } from 'lucide-react';
import { Avatar, Card, StatusBadge, cx } from './ui';
import { formatTime } from '../utils/date';

export default function DoctorCard({ doctor, onClick, showAvailability = true, selected = false, className }) {
  return (
    <Card onClick={onClick} className={cx(selected && 'border-primary ring-2 ring-primary/20', className)}>
      <div className="flex items-center gap-3">
        <Avatar name={doctor.name} uri={doctor.profileImage} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{doctor.name}</p>
          <p className="truncate text-sm text-primary">{doctor.specialization}</p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1">
              <Star className="size-3 fill-warning text-warning" /> {doctor.rating}
            </span>
            <span className="text-ink-muted">•</span>
            <span>{doctor.experienceYears} yrs exp</span>
            <span className="text-ink-muted">•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3 text-ink-muted" />
              {formatTime(doctor.startTime)}–{formatTime(doctor.endTime)}
            </span>
          </p>
        </div>
      </div>
      {showAvailability ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <StatusBadge status={doctor.status === 'inactive' ? 'inactive' : doctor.availability} />
          <span className="text-xs text-ink-muted">{(doctor.workingDays || []).join(' · ')}</span>
        </div>
      ) : null}
    </Card>
  );
}
