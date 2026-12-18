import colors from '../theme/colors';

export const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  WAITING: 'waiting', // checked in
  IN_CONSULTATION: 'in_consultation',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
};

export const STATUS_META = {
  pending: { label: 'Booked', color: colors.warning, bg: colors.warningLight },
  confirmed: { label: 'Confirmed', color: colors.info, bg: colors.infoLight },
  waiting: { label: 'Checked in', color: colors.primaryDark, bg: colors.primaryLight },
  in_consultation: { label: 'In consultation', color: colors.primaryDark, bg: colors.primaryLight },
  completed: { label: 'Completed', color: colors.success, bg: colors.successLight },
  cancelled: { label: 'Cancelled', color: colors.danger, bg: colors.dangerLight },
  no_show: { label: 'No show', color: colors.textMuted, bg: colors.surfaceAlt },
  active: { label: 'Active', color: colors.success, bg: colors.successLight },
  inactive: { label: 'Inactive', color: colors.textMuted, bg: colors.surfaceAlt },
  available: { label: 'Available', color: colors.success, bg: colors.successLight },
  busy: { label: 'Busy', color: colors.warning, bg: colors.warningLight },
  off: { label: 'Off duty', color: colors.textMuted, bg: colors.surfaceAlt },
};

export const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Booked', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Checked in', value: 'waiting' },
  { label: 'In consultation', value: 'in_consultation' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'No show', value: 'no_show' },
];
