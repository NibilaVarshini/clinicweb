import { Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import cx from './cx';

const VARIANTS = {
  filled: 'bg-primary text-white hover:bg-primary-dark',
  soft: 'bg-primary-light text-primary-dark hover:bg-primary/20',
  outline: 'border border-border bg-surface text-ink hover:bg-surface-alt',
  ghost: 'text-ink-secondary hover:bg-surface-alt',
  danger: 'bg-danger text-white hover:bg-danger/90',
  'danger-soft': 'bg-danger-light text-danger hover:bg-danger/15',
};
const SIZES = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
};

/**
 * Web version of PrimaryButton. Pass `to` to render a router link.
 * `title` or children give the label.
 */
export default function Button({
  title,
  children,
  variant = 'filled',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled = false,
  block = false,
  to,
  type = 'button',
  className,
  ...rest
}) {
  const classes = cx(
    'inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant] || VARIANTS.filled,
    SIZES[size] || SIZES.md,
    block && 'w-full',
    className,
  );
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {title ?? children}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

/** Square icon-only button with an accessible label. */
export function IconButton({ icon: Icon, label, className, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('inline-flex size-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-alt', className)}
      {...rest}>
      <Icon className="size-5" />
    </button>
  );
}
