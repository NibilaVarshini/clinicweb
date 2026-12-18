import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Web version of AppHeader: page title, optional subtitle, back button and
 * right-hand actions. `back` true goes back in history; a string goes to that path.
 */
export default function PageHeader({ title, subtitle, back, actions }) {
  const navigate = useNavigate();
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {back ? (
          <button
            type="button"
            onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
            aria-label="Back"
            className="rounded-lg border border-border bg-surface p-2 text-ink-secondary hover:bg-surface-alt">
            <ArrowLeft className="size-4" />
          </button>
        ) : null}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold sm:text-2xl">{title}</h1>
          {subtitle ? <p className="text-sm text-ink-secondary">{subtitle}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
