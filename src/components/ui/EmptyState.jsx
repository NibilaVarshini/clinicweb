import { Inbox, CircleAlert } from 'lucide-react';
import Button from './Button';
import cx from './cx';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
  variant = 'empty',
  className,
}) {
  const isError = variant === 'error';
  const IconComp = isError ? CircleAlert : Icon;
  return (
    <div className={cx('flex flex-col items-center gap-2 px-4 py-12 text-center', className)}>
      <span className={cx('rounded-full p-4', isError ? 'bg-danger-light text-danger' : 'bg-primary-light text-primary')}>
        <IconComp className="size-8" />
      </span>
      <h3 className="mt-2 font-semibold">{title}</h3>
      {message ? <p className="max-w-sm whitespace-pre-line text-sm text-ink-secondary">{message}</p> : null}
      {actionLabel && onAction ? (
        <Button className="mt-2" size="sm" variant={isError ? 'outline' : 'soft'} onClick={onAction} title={actionLabel} />
      ) : null}
    </div>
  );
}

export function ErrorState({ message, onRetry, className }) {
  return (
    <EmptyState
      variant="error"
      title="Something went wrong"
      message={message}
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
      className={className}
    />
  );
}
