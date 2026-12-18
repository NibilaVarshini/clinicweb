import cx from './cx';

/** Shared look of text inputs, selects and textareas. */
export const inputClass = (error, withIcon) =>
  cx(
    'w-full rounded-lg border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted',
    'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-surface-alt',
    error ? 'border-danger' : 'border-border',
    withIcon && 'pl-9',
  );

export default inputClass;
