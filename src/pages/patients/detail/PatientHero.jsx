import { Calendar, Phone } from 'lucide-react';
import { Avatar, Card } from '../../../components/ui';
import { ageFromDOB, formatDate, formatTime } from '../../../utils/date';

/** Top card: photo, name, phone, age · gender · ID, and the next appointment. */
export default function PatientHero({ patient, nextAppointment }) {
  const age = ageFromDOB(patient.dob);
  return (
    <Card className="mb-5 flex flex-wrap items-center gap-4 p-5">
      <Avatar name={patient.name} uri={patient.profileImage} size={72} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-xl font-bold">{patient.name}</h2>
        <p className="text-sm text-ink-secondary">{[age !== '' ? `${age} yrs` : null, patient.gender, patient.patientCode].filter(Boolean).join(' · ')}</p>
        {patient.phone ? (
          <a href={`tel:${patient.phone.replace(/\s/g, '')}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            <Phone className="size-3.5" /> {patient.phone}
          </a>
        ) : (
          <p className="mt-1 text-sm text-ink-muted">—</p>
        )}
      </div>
      <div className="flex items-center gap-3 rounded-xl bg-primary-light/60 px-4 py-3">
        <Calendar className="size-5 text-primary" />
        <div>
          <p className="text-xs text-ink-muted">Next appointment</p>
          <p className="text-sm font-semibold">
            {nextAppointment ? `${formatDate(nextAppointment.date)} · ${formatTime(nextAppointment.time)}` : 'None scheduled'}
          </p>
        </div>
      </div>
    </Card>
  );
}
