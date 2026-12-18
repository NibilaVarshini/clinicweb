import { ErrorState, Spinner } from '../../components/ui';
import DashboardHeader from '../../components/DashboardHeader';

/**
 * Dashboard frame: the greeting header, then a spinner, an error with retry,
 * or the page body once `data` has loaded.
 */
export function DashboardFrame({ header, data, loading, error, reload, children }) {
  return (
    <>
      <DashboardHeader {...header} />
      {loading && !data ? <Spinner /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data ? children() : null}
    </>
  );
}

/** Titled block on a dashboard. */
export function Section({ title, action, children, className }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
