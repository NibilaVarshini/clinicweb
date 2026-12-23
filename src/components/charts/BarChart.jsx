/** data: [{ label, value }]. Same props as the mobile BarChart. */
export default function BarChart({ data = [], height = 180, color = '#043963', formatValue = v => String(v) }) {
  const max = Math.max(1, ...data.map(d => Number(d.value) || 0));
  const chartH = height - 40;
  return (
    <div className="flex items-end gap-2" style={{ height }} role="img" aria-label={data.map(d => `${d.label}: ${formatValue(d.value)}`).join(', ')}>
      {data.map((d, i) => {
        const h = Math.max(2, ((Number(d.value) || 0) / max) * chartH);
        return (
          <div key={`${d.label}-${i}`} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] font-medium text-ink-secondary">{formatValue(d.value)}</span>
            <div className="w-full max-w-10 rounded-t-md" style={{ height: h, backgroundColor: color }} />
            <span className="text-[11px] text-ink-muted">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
