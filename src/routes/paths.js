// Every URL in one place, so pages never hard-code paths (web version of navigation/routes.js).
export const paths = {
  // Auth (public)
  welcome: '/welcome',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  verifyOtp: '/verify-otp',
  resetPassword: '/reset-password',

  // Shared
  dashboard: '/',
  profile: '/profile',
  profileEdit: '/profile/edit',

  patients: '/patients',
  patientNew: '/patients/new',
  patient: id => `/patients/${id}`,
  patientEdit: id => `/patients/${id}/edit`,

  doctors: '/doctors',
  doctorNew: '/doctors/new',
  doctor: id => `/doctors/${id}`,
  doctorEdit: id => `/doctors/${id}/edit`,
  doctorSchedule: id => `/doctors/${id}/schedule`,

  appointments: '/appointments',
  /** Optional prefill: { patientId, doctorId }. */
  appointmentNew: (prefill = {}) => {
    const q = new URLSearchParams(Object.entries(prefill).filter(([, v]) => v != null && v !== '')).toString();
    return `/appointments/new${q ? `?${q}` : ''}`;
  },
  appointment: id => `/appointments/${id}`,
  /** Consultation for an appointment (mobile: CONSULTATION { appointmentId }). */
  consultation: appointmentId => `/appointments/${appointmentId}/consultation`,

  prescriptions: '/prescriptions',
  prescription: id => `/prescriptions/${id}`,
  /** Prescription editor for a consultation (mobile: EDIT_PRESCRIPTION { consultationId }). */
  prescriptionEdit: consultationId => `/consultations/${consultationId}/prescription`,

  // Receptionist front desk
  payments: '/payments',
  paymentCollect: '/payments/collect',
  paymentBill: id => `/payments/${id}/bill`,

  // Admin
  admin: {
    payments: '/admin/payments',
    dues: '/admin/dues',
    cashClose: '/admin/cash-close',
    refunds: '/admin/refunds',
    patients: '/admin/patients',
    patient: id => `/admin/patients/${id}`,
    printouts: '/admin/printouts',
    printTemplate: '/admin/print-template',
    printHistory: '/admin/print-history',
    bills: '/admin/bills',
    bill: id => `/admin/bills/${id}`,
    reports: '/admin/reports',
    assets: '/admin/assets',
    asset: id => `/admin/assets/${id}`,
    expenses: '/admin/expenses',
    employees: '/admin/employees',
    employee: id => `/admin/employees/${id}`,
    nurses: '/admin/nurses',
    medicines: '/admin/medicines',
  },
};

export default paths;
