import { ChevronRight, Phone } from 'lucide-react';
import { Avatar, Card } from './ui';
import { ageFromDOB } from '../utils/date';

export default function PatientCard({ patient, onClick, right, className }) {
  return (
    <Card onClick={onClick} className={className}>
      <div className="flex items-center gap-3">
        <Avatar name={patient.name} uri={patient.profileImage} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{patient.name}</p>
          <p className="truncate text-sm text-ink-secondary">
            {patient.patientCode} · {patient.gender}, {ageFromDOB(patient.dob)} yrs
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
            <Phone className="size-3" /> {patient.phone}
          </p>
          {patient.condition ? <p className="mt-0.5 truncate text-xs font-medium text-primary">{patient.condition}</p> : null}
        </div>
        {right || (onClick ? <ChevronRight className="size-5 text-ink-muted" /> : null)}
      </div>
    </Card>
  );
}
