import { STATUS_META } from '../../constants/appointmentStatus';
import cx from './cx';

/** Coloured pill for a status key (see STATUS_META) or a custom label. */
export default function StatusBadge({ status, label, color, bg, className }) {
  const meta = STATUS_META[status] || {};
  const fg = color || meta.color || '#4A5B70';
  const back = bg || meta.bg || '#F1F5F8';
  return (
    <span
      className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', className)}
      style={{ color: fg, backgroundColor: back }}>
      {label || meta.label || status}
    </span>
  );
}
