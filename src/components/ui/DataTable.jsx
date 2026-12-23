import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import cx from './cx';

/**
 * Web version of RecordTable / FlatList lists.
 * columns: [{ key, label, render?(row), sortable?, sortValue?(row), align?, className? }]
 * Paginates on the client when `pageSize` is set.
 */
export default function DataTable({
  columns = [],
  rows = [],
  rowKey = r => r.id,
  onRowClick,
  empty = 'No records yet.',
  pageSize = 0,
  className,
}) {
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find(c => c.key === sort.key);
    const get = col?.sortValue || (r => r[sort.key]);
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sort, columns]);

  const pages = pageSize ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const current = Math.min(page, pages - 1);
  const visible = pageSize ? sorted.slice(current * pageSize, (current + 1) * pageSize) : sorted;

  // Key-value tables pass blank labels: skip the header row entirely.
  const showHeader = columns.some(c => c.label);

  const toggleSort = key =>
    setSort(s => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }));

  return (
    <div className={cx('overflow-hidden rounded-xl border border-border bg-surface', className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          {showHeader ? (
          <thead className="bg-surface-alt text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              {columns.map(col => (
                <th key={col.key} scope="col" className={cx('px-4 py-3 font-semibold whitespace-nowrap', col.align === 'right' && 'text-right')}>
                  {col.sortable ? (
                    <button type="button" onClick={() => toggleSort(col.key)} className="inline-flex items-center gap-1 uppercase">
                      {col.label}
                      {sort?.key === col.key ? (
                        sort.dir === 'asc' ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />
                      ) : null}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          ) : null}
          <tbody>
            {visible.length ? (
              visible.map((row, i) => (
                <tr
                  key={rowKey(row) ?? i}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? e => e.key === 'Enter' && onRowClick(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cx('border-t border-border', !showHeader && 'first:border-t-0', onRowClick && 'cursor-pointer hover:bg-primary-light/40')}>
                  {columns.map(col => (
                    <td key={col.key} className={cx('px-4 py-3 align-middle', col.align === 'right' && 'text-right', col.className)}>
                      {col.render ? col.render(row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-ink-muted">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pageSize && pages > 1 ? (
        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-sm text-ink-secondary">
          <span>
            {current * pageSize + 1}–{Math.min(sorted.length, (current + 1) * pageSize)} of {sorted.length}
          </span>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)} className="rounded p-1 hover:bg-surface-alt disabled:opacity-40">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" aria-label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="rounded p-1 hover:bg-surface-alt disabled:opacity-40">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
