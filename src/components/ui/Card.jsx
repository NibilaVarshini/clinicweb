import cx from './cx';

/** Surface panel. With onClick it becomes a focusable button-like card. */
export default function Card({ children, onClick, padded = true, className, as: Tag = 'div', ...rest }) {
  const interactive = !!onClick;
  return (
    <Tag
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick(e)) : undefined}
      className={cx(
        'rounded-xl border border-border bg-surface shadow-card',
        padded && 'p-4',
        interactive && 'cursor-pointer transition hover:border-primary/40 hover:shadow-md',
        className,
      )}
      {...rest}>
      {children}
    </Tag>
  );
}
