// Who may open each signed-in page. The router builds its guards from this
// table, and the post-login redirect checks it, so the two never disagree.
import { matchPath } from 'react-router-dom';
import { ROLES } from '../constants/roles';
import { PERMISSIONS as P, hasPermission } from '../constants/permissions';
import paths from './paths';

const { ADMIN, DOCTOR, RECEPTIONIST, NURSE, PATIENT } = ROLES;
const STAFF = [ADMIN, DOCTOR, RECEPTIONIST, NURSE];

/** pattern → { roles?, permission? }. A route not listed is open to every signed-in user. */
export const ACCESS = {
  '/': {},
  '/profile': {},
  '/profile/edit': {},

  '/appointments': {},
  '/appointments/new': { permission: P.APPOINTMENT_CREATE },
  '/appointments/:id': {},
  '/appointments/:id/consultation': { roles: [ADMIN, DOCTOR] },

  '/patients': { roles: STAFF },
  '/patients/new': { permission: P.PATIENT_CREATE },
  '/patients/:id': { roles: STAFF },
  '/patients/:id/edit': { permission: P.PATIENT_EDIT },

  '/doctors': { roles: [ADMIN, RECEPTIONIST] },
  '/doctors/new': { permission: P.DOCTOR_MANAGE },
  '/doctors/:id': { roles: [ADMIN, RECEPTIONIST, DOCTOR, PATIENT] },
  '/doctors/:id/edit': { permission: P.DOCTOR_MANAGE },
  '/doctors/:id/schedule': { roles: [ADMIN, DOCTOR] },

  '/prescriptions': { roles: [ADMIN, DOCTOR, PATIENT] },
  '/prescriptions/:id': { roles: [ADMIN, DOCTOR, PATIENT] },
  '/consultations/:consultationId/prescription': { permission: P.PRESCRIPTION_EDIT },

  '/payments': { roles: [RECEPTIONIST, ADMIN] },
  '/payments/collect': { roles: [RECEPTIONIST, ADMIN] },
  '/payments/:id/bill': { roles: [RECEPTIONIST, ADMIN] },

  '/admin/*': { roles: [ADMIN] },
};

const PATTERNS = Object.keys(ACCESS);

/** The rule for a route pattern, as written in the router. */
export function ruleFor(pattern) {
  return ACCESS[pattern] || {};
}

/** Whether `user` passes `rule` ({ roles?, permission? }). */
export function allowed(user, rule = {}) {
  if (!user) return false;
  const roleOk = !rule.roles || rule.roles.includes(user.role);
  const permOk = !rule.permission || hasPermission(user.role, rule.permission);
  return roleOk && permOk;
}

/** Whether `user` may open `pathname`. Unknown paths are refused, so they never become a landing page. */
export function canOpen(user, pathname) {
  if (!user || !pathname) return false;
  // Exact patterns first, so '/appointments/new' is not read as '/appointments/:id'.
  const exact = PATTERNS.find(p => !p.includes(':') && !p.includes('*') && matchPath({ path: p, end: true }, pathname));
  const pattern = exact || PATTERNS.find(p => matchPath({ path: p, end: true }, pathname));
  return pattern ? allowed(user, ACCESS[pattern]) : false;
}

/** Each role's first page: nurses have no dashboard, their first tab is Appointments. */
export function homePath(user) {
  switch (user?.role) {
    case ADMIN:
    case DOCTOR:
    case RECEPTIONIST:
    case PATIENT:
      return paths.dashboard;
    case NURSE:
      return paths.appointments;
    default:
      return paths.profile;
  }
}

/**
 * Where a user goes after signing in: back to the page they were sent away
 * from (`from` is a router location) when their role may open it, otherwise
 * their home page. A page from an earlier user's session is never reused blindly.
 */
export function landingPath(user, from) {
  const target = from?.pathname ? `${from.pathname}${from.search || ''}` : '';
  if (target && from.pathname !== paths.dashboard && canOpen(user, from.pathname)) return target;
  return homePath(user);
}
