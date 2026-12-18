import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Spinner from '../components/ui/Spinner';
import Forbidden from '../pages/Forbidden';
import paths from './paths';
import { landingPath } from './access';

/** Signed-in area: waits for the saved session, then sends guests to /login. */
export function RequireAuth() {
  const { user, restoring } = useAuth();
  const location = useLocation();
  if (restoring) return <Spinner fullScreen label="Restoring your session…" />;
  if (!user) return <Navigate to={paths.login} replace state={{ from: location }} />;
  return <Outlet />;
}

/**
 * Auth pages: a signed-in user goes to the app instead. This is the only
 * redirect after login or sign-up: back to the page they were sent away from
 * when their role may open it, otherwise their role's home page.
 */
export function GuestOnly() {
  const { user, restoring } = useAuth();
  const location = useLocation();
  if (restoring) return <Spinner fullScreen label="Loading…" />;
  if (user) return <Navigate to={landingPath(user, location.state?.from)} replace />;
  return <Outlet />;
}

/**
 * Limits a route to some roles and/or a permission (see constants/permissions.js).
 * The server enforces the same rules; this only hides pages that would fail.
 */
export function Allow({ roles, permission, children }) {
  const { user, can } = useAuth();
  const roleOk = !roles || roles.includes(user?.role);
  const permOk = !permission || can(permission);
  if (!roleOk || !permOk) return <Forbidden />;
  return children ?? <Outlet />;
}
