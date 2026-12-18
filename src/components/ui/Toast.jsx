import { CircleCheck, CircleAlert, Info, X } from 'lucide-react';

const TYPES = {
  success: { icon: CircleCheck, cls: 'border-success/30 text-success' },
  error: { icon: CircleAlert, cls: 'border-danger/30 text-danger' },
  info: { icon: Info, cls: 'border-info/30 text-info' },
};

export default function Toast({ message, type = 'success', onClose }) {
  const t = TYPES[type] || TYPES.info;
  const Icon = t.icon;
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`fixed right-4 bottom-4 z-[60] flex max-w-sm items-start gap-3 rounded-xl border bg-surface px-4 py-3 shadow-lg ${t.cls}`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <p className="flex-1 whitespace-pre-line text-sm text-ink">{message}</p>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="text-ink-muted hover:text-ink">
        <X className="size-4" />
      </button>
    </div>
  );
}
