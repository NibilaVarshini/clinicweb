import { Search, SlidersHorizontal } from 'lucide-react';
import cx from './cx';

export default function SearchBar({ value, onChange, placeholder = 'Search', onFilterClick, filterActive = false, className, autoFocus }) {
  return (
    <div className={cx('flex items-center gap-2', className)}>
      <label className="relative flex-1">
        <span className="sr-only">{placeholder}</span>
        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-ink-muted" />
        <input
          type="search"
          value={value}
          autoFocus={autoFocus}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </label>
      {onFilterClick ? (
        <button
          type="button"
          onClick={onFilterClick}
          aria-label="Filters"
          className={cx(
            'relative inline-flex size-9 items-center justify-center rounded-lg border',
            filterActive ? 'border-primary bg-primary-light text-primary-dark' : 'border-border bg-surface text-ink-secondary',
          )}>
          <SlidersHorizontal className="size-4" />
          {filterActive ? <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-primary" /> : null}
        </button>
      ) : null}
    </div>
  );
}
