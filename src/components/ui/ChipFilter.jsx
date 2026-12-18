import cx from './cx';

/** Row of toggle chips. options: [{ label, value }] */
export default function ChipFilter({ options = [], value, onChange, className }) {
  return (
    <div role="tablist" className={cx('flex flex-wrap gap-2', className)}>
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
              active ? 'border-primary bg-primary text-white' : 'border-border bg-surface text-ink-secondary hover:border-primary/50',
            )}>
            {o.label}
            {o.count != null ? <span className="ml-1 opacity-75">{o.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
