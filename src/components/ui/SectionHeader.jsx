import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from './Button';
import cx from './cx';

export default function SectionHeader({ title, actionLabel, onAction, actionTo, onAdd, addLabel = 'Add', addIcon = Plus, className, children }) {
  return (
    <div className={cx('mb-3 flex items-center justify-between gap-2', className)}>
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="flex items-center gap-2">
        {children}
        {actionLabel && actionTo ? (
          <Link to={actionTo} className="text-sm font-medium text-primary hover:underline">
            {actionLabel}
          </Link>
        ) : actionLabel && onAction ? (
          <button type="button" onClick={onAction} className="text-sm font-medium text-primary hover:underline">
            {actionLabel}
          </button>
        ) : null}
        {onAdd ? <Button size="sm" variant="soft" icon={addIcon} onClick={onAdd} title={addLabel} /> : null}
      </div>
    </div>
  );
}
