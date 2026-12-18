import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, LogOut, CircleUser, ChevronDown } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useConfirm from '../hooks/useConfirm';
import { ROLE_LABELS } from '../constants/roles';
import Avatar from '../components/ui/Avatar';
import paths from '../routes/paths';

export default function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = e => !menu.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const onLogout = async () => {
    setOpen(false);
    const ok = await confirm({ title: 'Log out?', message: 'You will need to sign in again.', confirmText: 'Log out', destructive: true });
    if (!ok) return;
    await logout();
    navigate(paths.login, { replace: true });
  };

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-ink-secondary hover:bg-surface-alt lg:hidden">
        <Menu className="size-5" />
      </button>
      <div className="flex-1" />
      <div className="relative" ref={menu}>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface-alt">
          <Avatar name={user?.name} uri={user?.profileImage} size={32} />
          <span className="hidden text-left sm:block">
            <span className="block text-sm leading-tight font-semibold">{user?.name}</span>
            <span className="block text-xs text-ink-muted">{ROLE_LABELS[user?.role] || user?.role}</span>
          </span>
          <ChevronDown className="size-4 text-ink-muted" />
        </button>
        {open ? (
          <div role="menu" className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-surface p-1 shadow-lg">
            <Link role="menuitem" to={paths.profile} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-surface-alt">
              <CircleUser className="size-4" /> My profile
            </Link>
            <button role="menuitem" type="button" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-danger-light">
              <LogOut className="size-4" /> Log out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
