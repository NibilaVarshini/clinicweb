import { NavLink } from 'react-router-dom';
import { Activity, X } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { navFor } from '../routes/navConfig';
import { CLINIC } from '../config/config';
import cx from '../components/ui/cx';

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const groups = navFor(user);
  return (
    <>
      {open ? <div className="fixed inset-0 z-30 bg-[#102030]/40 lg:hidden" onClick={onClose} aria-hidden="true" /> : null}
      <aside
        className={cx(
          'no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}>
        <div className="flex h-16 items-center justify-between gap-2 px-5">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-primary p-1.5 text-white">
              <Activity className="size-5" />
            </span>
            <span className="font-bold">{CLINIC.name}</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close menu" className="rounded p-1 text-ink-muted lg:hidden">
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label="Main">
          {groups.map((group, gi) => (
            <div key={gi} className="mt-4">
              {group.title ? (
                <p className="px-3 pb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">{group.title}</p>
              ) : null}
              <ul className="flex flex-col gap-0.5">
                {group.items.map(({ label, to, icon: Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cx(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          isActive ? 'bg-primary-light text-primary-dark' : 'text-ink-secondary hover:bg-surface-alt hover:text-ink',
                        )
                      }>
                      <Icon className="size-4.5" />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
