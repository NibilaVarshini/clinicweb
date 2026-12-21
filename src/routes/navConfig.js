// Sidebar menu per role: the mobile bottom tabs (roleNavigators.js) and the
// More screen (MoreScreen.jsx) merged into one list.
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  Pill,
  CircleUser,
  IndianRupee,
  ClipboardList,
  Wallet,
  Undo2,
  Landmark,
  Printer,
  Receipt,
  Package,
  ReceiptText,
  UserCog,
  HeartPulse,
  FolderHeart,
  House,
} from 'lucide-react';
import { ROLES } from '../constants/roles';
import paths from './paths';

const item = (label, to, icon, end = false) => ({ label, to, icon, end });

export const NAV = {
  [ROLES.ADMIN]: [
    {
      items: [
        item('Dashboard', paths.dashboard, LayoutDashboard, true),
        item('Appointments', paths.appointments, CalendarDays),
        item('Patients', paths.patients, Users),
        item('Doctors', paths.doctors, Stethoscope),
      ],
    },
    {
      title: 'Money',
      items: [
        item('Payments', paths.admin.payments, IndianRupee),
        item('Dues', paths.admin.dues, Wallet),
        item('Refunds', paths.admin.refunds, Undo2),
        item('Cash closing', paths.admin.cashClose, Landmark),
        item('Reports', paths.admin.reports, ClipboardList),
        item('Medicine prices', paths.admin.medicines, Pill),
      ],
    },
    {
      title: 'Clinic',
      items: [
        item('Patients overview', paths.admin.patients, FolderHeart),
        item('Printouts', paths.admin.printouts, Printer),
        item('Reception bills', paths.admin.bills, Receipt),
        item('Assets', paths.admin.assets, Package),
        item('Expenses', paths.admin.expenses, ReceiptText),
        item('Employees', paths.admin.employees, UserCog),
        item('Nurses', paths.admin.nurses, HeartPulse),
      ],
    },
  ],
  [ROLES.DOCTOR]: [
    {
      items: [
        item('Dashboard', paths.dashboard, LayoutDashboard, true),
        item('Appointments', paths.appointments, CalendarDays),
        item('Patients', paths.patients, Users),
      ],
    },
  ],
  [ROLES.RECEPTIONIST]: [
    {
      items: [
        item('Dashboard', paths.dashboard, LayoutDashboard, true),
        item('Appointments', paths.appointments, CalendarDays),
        item('Patients', paths.patients, Users),
        item('Payments', paths.payments, IndianRupee),
      ],
    },
  ],
  [ROLES.NURSE]: [
    {
      items: [item('Appointments', paths.appointments, CalendarDays), item('Patients', paths.patients, Users)],
    },
  ],
  [ROLES.PATIENT]: [
    {
      items: [
        item('Home', paths.dashboard, House, true),
        item('Appointments', paths.appointments, CalendarDays),
        item('Prescriptions', paths.prescriptions, Pill),
        item('Profile', paths.profile, CircleUser),
      ],
    },
  ],
};

/** Extra items for the signed-in user (e.g. a doctor's own schedule). */
export function navFor(user) {
  const groups = NAV[user?.role] || [];
  if (user?.role === ROLES.DOCTOR && user.doctorId) {
    return [...groups, { title: 'Me', items: [item('My schedule', paths.doctorSchedule(user.doctorId), CalendarDays)] }];
  }
  return groups;
}
