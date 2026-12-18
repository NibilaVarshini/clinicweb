import cx from './cx';

/** Underlined tab bar. tabs: [{ value, label }] */
export default function Tabs({ tabs = [], value, onChange, className }) {
  return (
    <div role="tablist" className={cx('mb-4 flex gap-1 overflow-x-auto border-b border-border', className)}>
      {tabs.map(t => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cx(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
              active ? 'border-primary text-primary' : 'border-transparent text-ink-secondary hover:text-ink',
            )}>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
