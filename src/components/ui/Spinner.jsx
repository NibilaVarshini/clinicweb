import { Loader2 } from 'lucide-react';
import cx from './cx';

/** Web version of LoadingIndicator. */
export default function Spinner({ label = 'Loading…', fullScreen = false, className }) {
  return (
    <div
      role="status"
      className={cx('flex flex-col items-center justify-center gap-2 py-12 text-ink-muted', fullScreen && 'min-h-screen', className)}>
      <Loader2 className="size-7 animate-spin text-primary" />
      {label ? <span className="text-sm">{label}</span> : null}
    </div>
  );
}
