import cx from './cx';

/** Web version of DashboardStatCard. */
export default function StatCard({ icon: Icon, label, value, color = '#0E9F9A', tint = '#D7F2EF', onClick, className }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx(
        'flex flex-col items-start gap-2 rounded-xl border border-border bg-surface p-4 text-left shadow-card',
        onClick && 'transition hover:border-primary/40 hover:shadow-md',
        className,
      )}>
      <span className="rounded-lg p-2" style={{ backgroundColor: tint, color }}>
        {Icon ? <Icon className="size-5" /> : null}
      </span>
      <span className="text-2xl font-bold">{value}</span>
      <span className="text-sm text-ink-secondary">{label}</span>
    </Tag>
  );
}

/** Responsive grid for stat cards. */
export function StatGrid({ children, className }) {
  return <div className={cx('grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4', className)}>{children}</div>;
}
