import { PageHeader, Spinner, ErrorState, Card, cx } from '../../components/ui';
import paths from '../../routes/paths';

/**
 * Shell shared by the admin module pages (mobile: AppHeader + adminModuleBackProps).
 * Shows the spinner or error state until `ready`, then the children.
 */
export function AdminPage({ title, subtitle, actions, back = paths.dashboard, loading, error, ready, onRetry, children }) {
  return (
    <>
      <PageHeader title={title} subtitle={ready ? subtitle : undefined} back={back} actions={actions} />
      {!ready && loading ? <Spinner /> : !ready && error ? <ErrorState message={error} onRetry={onRetry} /> : children}
    </>
  );
}

/** Big figure card: "Total collected today ₹12,000". */
export function TotalCard({ label, value, tone = 'primary', className, children }) {
  const color = { primary: 'text-primary-dark', danger: 'text-danger', success: 'text-success', info: 'text-info' }[tone];
  return (
    <Card className={className}>
      <p className="text-sm text-ink-secondary">{label}</p>
      <p className={cx('mt-1 text-3xl font-bold', color)}>{value}</p>
      {children}
    </Card>
  );
}

/** Form panel with a title, shown above a list when "Add" is pressed. */
export function FormCard({ title, onSubmit, children, className }) {
  return (
    <Card className={cx('mb-5', className)}>
      {title ? <h2 className="mb-3 text-base font-semibold">{title}</h2> : null}
      <form
        noValidate
        onSubmit={e => {
          e.preventDefault();
          onSubmit();
        }}
        className="grid gap-3 sm:grid-cols-2">
        {children}
      </form>
    </Card>
  );
}

/** Two-column-wide cell inside a FormCard grid. */
export function Wide({ children }) {
  return <div className="sm:col-span-2">{children}</div>;
}
