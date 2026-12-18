import { useEffect } from 'react';
import { Pencil, X } from 'lucide-react';
import { Avatar } from './ui';

/** Full-screen photo preview. `onEdit` shows a change-photo button. */
export default function PhotoViewer({ open, name, uri, onClose, onEdit }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = e => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={name} className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center gap-3 px-4 py-3 text-white">
        <button type="button" onClick={onClose} aria-label="Close photo" className="rounded-lg p-1.5 hover:bg-white/10">
          <X className="size-6" />
        </button>
        <span className="flex-1 truncate font-semibold">{name}</span>
        {onEdit ? (
          <button type="button" onClick={onEdit} aria-label="Change photo" className="rounded-lg p-1.5 hover:bg-white/10">
            <Pencil className="size-5" />
          </button>
        ) : null}
      </div>
      <div className="flex flex-1 items-center justify-center p-4" onClick={onClose}>
        {uri ? <img src={uri} alt={name} className="max-h-full max-w-full object-contain" /> : <Avatar name={name} size={220} />}
      </div>
    </div>
  );
}
