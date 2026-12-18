import cx from './cx';

export default function InfoRow({ label, value, icon: Icon, last = false }) {
  return (
    <div className={cx('flex items-start gap-3 py-2.5', !last && 'border-b border-border')}>
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0 text-ink-muted" /> : null}
      <span className="w-40 shrink-0 text-sm text-ink-muted">{label}</span>
      <span className="min-w-0 flex-1 text-sm font-medium break-words whitespace-pre-line">
        {value === null || value === undefined || value === '' ? '—' : value}
      </span>
    </div>
  );
}
