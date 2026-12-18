/** data: [{ label, value }]. Same props as the mobile LineChart; scales to its container width. */
export default function LineChart({ data = [], height = 180, color = '#0E9F9A', formatValue = v => String(v) }) {
  const width = 600;
  const top = 24;
  const bottom = 24;
  const side = 24;
  const chartH = height - top - bottom;
  const max = Math.max(1, ...data.map(d => Number(d.value) || 0));
  const min = Math.min(0, ...data.map(d => Number(d.value) || 0));
  const step = data.length > 1 ? (width - side * 2) / (data.length - 1) : 0;
  const points = data.map((d, i) => ({
    x: data.length > 1 ? side + i * step : width / 2,
    y: top + chartH - (((Number(d.value) || 0) - min) / (max - min || 1)) * chartH,
    ...d,
  }));
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
  const area = points.length ? `${path} L${points[points.length - 1].x},${top + chartH} L${points[0].x},${top + chartH} Z` : '';
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} role="img" aria-label={data.map(d => `${d.label}: ${formatValue(d.value)}`).join(', ')}>
      <path d={area} fill={color} opacity="0.1" />
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#fff" stroke={color} strokeWidth="2" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fill="#14233A">
            {formatValue(p.value)}
          </text>
          <text x={p.x} y={height - 6} textAnchor="middle" fontSize="11" fill="#8494A7">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
