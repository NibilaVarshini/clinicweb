import { Spinner, cx } from './ui';
import { formatTime } from '../utils/date';

/** slots: [{ time: 'HH:mm', available: boolean }] */
export default function TimeSlotSelector({ slots = [], value, onChange, loading, emptyText }) {
  if (loading) return <Spinner label="Checking availability…" className="py-6" />;
  if (!slots.length) return <p className="py-3 text-sm text-ink-muted">{emptyText || 'No slots available on this day.'}</p>;
  return (
    <div role="listbox" aria-label="Time slots" className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      {slots.map(slot => {
        const active = slot.time === value;
        return (
          <button
            key={slot.time}
            type="button"
            role="option"
            aria-selected={active}
            disabled={!slot.available}
            onClick={() => onChange(slot.time)}
            className={cx(
              'rounded-lg border px-2 py-2 text-sm font-medium transition-colors',
              active && 'border-primary bg-primary text-white',
              !active && slot.available && 'border-border bg-surface hover:border-primary/60',
              !slot.available && 'cursor-not-allowed border-border bg-surface-alt text-ink-muted line-through',
            )}>
            {formatTime(slot.time)}
          </button>
        );
      })}
    </div>
  );
}
