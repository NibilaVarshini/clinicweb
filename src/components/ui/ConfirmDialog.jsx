import { CircleHelp, TriangleAlert } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const Icon = destructive ? TriangleAlert : CircleHelp;
  return (
    <Modal open={open} onClose={onCancel} size="sm">
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <span className={destructive ? 'rounded-full bg-danger-light p-3 text-danger' : 'rounded-full bg-primary-light p-3 text-primary'}>
          <Icon className="size-6" />
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
        {message ? <p className="text-sm text-ink-secondary">{message}</p> : null}
        <div className="mt-2 flex w-full gap-2">
          <Button variant="outline" block onClick={onCancel} title={cancelText} />
          <Button variant={destructive ? 'danger' : 'filled'} block onClick={onConfirm} title={confirmText} autoFocus />
        </div>
      </div>
    </Modal>
  );
}
