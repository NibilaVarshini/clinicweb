import { useState } from 'react';
import cx from './cx';

const PALETTE = ['#0E9F9A', '#2F80ED', '#9B51E0', '#E8A317', '#22A06B', '#E5484D'];

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

/** Photo when `uri` loads, otherwise coloured initials. */
export default function Avatar({ name = '', size = 40, uri, className }) {
  const [failed, setFailed] = useState(false);
  const color = PALETTE[[...String(name)].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (uri && !failed) {
    return (
      <img
        src={uri}
        alt={name}
        onError={() => setFailed(true)}
        style={style}
        className={cx('shrink-0 rounded-full object-cover', className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, backgroundColor: `${color}1f`, color }}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', className)}>
      {initials(name)}
    </span>
  );
}
