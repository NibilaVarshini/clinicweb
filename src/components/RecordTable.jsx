import DataTable from './ui/DataTable';

/**
 * Record table for the patient module (mobile RecordTable props).
 * columns: [{ key, label }], rows keyed by column.key; onRowClick makes rows clickable.
 */
export default function RecordTable({ columns = [], rows = [], empty = 'No records yet.', onRowClick, className }) {
  const cols = columns.map((col, i) => ({
    ...col,
    className: i === 0 && onRowClick ? 'font-medium text-primary' : 'whitespace-pre-line',
    render: row => {
      const v = row[col.key];
      return v === null || v === undefined || v === '' ? '—' : v;
    },
  }));
  return (
    <DataTable
      columns={cols}
      rows={rows}
      rowKey={r => r.id}
      empty={empty}
      onRowClick={onRowClick}
      className={className}
    />
  );
}
