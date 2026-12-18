import { ChevronRight, Pill } from 'lucide-react';
import { Card } from './ui';
import { formatDate } from '../utils/date';

export default function PrescriptionCard({ prescription, doctor, patient, onClick, className }) {
  const items = prescription.items || [];
  const names = items.map(i => i.name.split(' ')[0]).join(', ');
  return (
    <Card onClick={onClick} className={className}>
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-primary-light p-2.5 text-primary">
          <Pill className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {items.length} medicine{items.length === 1 ? '' : 's'}
            {prescription.version > 1 ? <span className="ml-2 text-xs font-medium text-accent">v{prescription.version}</span> : null}
          </p>
          <p className="truncate text-sm text-ink-secondary">{names}</p>
          <p className="truncate text-xs text-ink-muted">
            {formatDate(prescription.date)}
            {doctor ? ` · ${doctor.name}` : ''}
            {patient ? ` · ${patient.name}` : ''}
          </p>
        </div>
        {onClick ? <ChevronRight className="size-5 text-ink-muted" /> : null}
      </div>
    </Card>
  );
}
