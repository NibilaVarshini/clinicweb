import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import cx from './cx';

/** Dialog on a dimmed backdrop. Closes on Escape and on backdrop click. */
export default function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const panel = useRef(null);
  // Latest onClose in a ref: callers often pass a new function each render, and
  // re-running the effect would pull focus back to the panel on every keystroke.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const onKey = e => e.key === 'Escape' && closeRef.current?.();
    document.addEventListener('keydown', onKey);
    const previous = document.activeElement;
    panel.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#102030]/45 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onMouseDown={e => e.stopPropagation()}
        className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-surface shadow-xl outline-none sm:rounded-2xl', width)}>
        {title ? (
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-ink-muted hover:bg-surface-alt">
              <X className="size-5" />
            </button>
          </div>
        ) : null}
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex justify-end gap-2 border-t border-border px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}
