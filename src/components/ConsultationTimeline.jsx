import { cx } from './ui';
import { formatDate } from '../utils/date';

const painClass = score => (score >= 7 ? 'text-danger' : score >= 4 ? 'text-warning' : 'text-success');

/** Vertical timeline of consultations (newest first). doctorsById shows the doctor's name. */
export default function ConsultationTimeline({ items = [], doctorsById = {}, onItemClick }) {
  return (
    <ol>
      {items.map((c, index) => {
        const last = index === items.length - 1;
        const Body = onItemClick ? 'button' : 'div';
        return (
          <li key={c.id} className="flex gap-3">
            <div className="flex w-4 flex-col items-center">
              <span className={cx('mt-4 size-3 rounded-full border-2', index === 0 ? 'border-primary bg-primary' : 'border-primary bg-surface')} />
              {!last ? <span className="w-0.5 flex-1 bg-border" /> : null}
            </div>
            <Body
              type={onItemClick ? 'button' : undefined}
              onClick={onItemClick ? () => onItemClick(c) : undefined}
              className={cx(
                'mb-3 flex-1 rounded-xl border border-border bg-surface p-3 text-left shadow-card',
                onItemClick && 'transition hover:border-primary/40',
              )}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{formatDate(c.date)}</span>
                {c.painScore != null ? <span className={cx('text-xs font-semibold', painClass(c.painScore))}>Pain {c.painScore}/10</span> : null}
              </div>
              {c.diagnosis ? <p className="mt-1 font-medium">{c.diagnosis}</p> : null}
              {c.chiefComplaints ? <p className="line-clamp-2 text-sm text-ink-secondary">{c.chiefComplaints}</p> : null}
              {doctorsById[c.doctorId] ? <p className="mt-1 text-xs text-primary">{doctorsById[c.doctorId].name}</p> : null}
              {c.version > 1 ? <p className="mt-1 text-xs text-accent">Revised · v{c.version}</p> : null}
            </Body>
          </li>
        );
      })}
    </ol>
  );
}
