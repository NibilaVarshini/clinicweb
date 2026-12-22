import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireAuth, GuestOnly, Allow } from './guards';
import { ruleFor } from './access';
import AppLayout from '../layouts/AppLayout';
import NotFound from '../pages/NotFound';
import RouteError from '../pages/RouteError';
import { isChunkLoadError, reloadForNewBuild } from '../utils/chunkReload';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import OtpVerificationPage from '../pages/auth/OtpVerificationPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';

// Pages load on demand so each role downloads only what it opens. If a page's
// file is gone (the app was redeployed while this tab was open), reload once to
// get the new build; otherwise the error reaches RouteError.
const page = loader =>
  lazy(() =>
    loader().catch(error => {
      if (isChunkLoadError(error) && reloadForNewBuild()) return new Promise(() => {});
      throw error;
    }),
  );
const DashboardPage = page(() => import('../pages/dashboard/DashboardPage'));
const PatientListPage = page(() => import('../pages/patients/PatientListPage'));
const PatientDetailPage = page(() => import('../pages/patients/PatientDetailPage'));
const PatientFormPage = page(() => import('../pages/patients/PatientFormPage'));
const DoctorListPage = page(() => import('../pages/doctors/DoctorListPage'));
const DoctorDetailPage = page(() => import('../pages/doctors/DoctorDetailPage'));
const DoctorFormPage = page(() => import('../pages/doctors/DoctorFormPage'));
const DoctorSchedulePage = page(() => import('../pages/doctors/DoctorSchedulePage'));
const AppointmentListPage = page(() => import('../pages/appointments/AppointmentListPage'));
const AppointmentDetailPage = page(() => import('../pages/appointments/AppointmentDetailPage'));
const AppointmentFormPage = page(() => import('../pages/appointments/AppointmentFormPage'));
const ConsultationPage = page(() => import('../pages/clinical/ConsultationPage'));
const PrescriptionListPage = page(() => import('../pages/clinical/PrescriptionListPage'));
const PrescriptionDetailPage = page(() => import('../pages/clinical/PrescriptionDetailPage'));
const PrescriptionEditorPage = page(() => import('../pages/clinical/PrescriptionEditorPage'));
const ReceptionistPaymentsPage = page(() => import('../pages/reception/ReceptionistPaymentsPage'));
const CollectPaymentPage = page(() => import('../pages/reception/CollectPaymentPage'));
const BillPage = page(() => import('../pages/reception/BillPage'));
const ProfilePage = page(() => import('../pages/profile/ProfilePage'));
const EditProfilePage = page(() => import('../pages/profile/EditProfilePage'));
const AdminPaymentsPage = page(() => import('../pages/admin/AdminPaymentsPage'));
const AdminDuesPage = page(() => import('../pages/admin/AdminDuesPage'));
const AdminCashClosePage = page(() => import('../pages/admin/AdminCashClosePage'));
const AdminRefundsPage = page(() => import('../pages/admin/AdminRefundsPage'));
const AdminPatientsOverviewPage = page(() => import('../pages/admin/AdminPatientsOverviewPage'));
const AdminPatientRecordPage = page(() => import('../pages/admin/AdminPatientRecordPage'));
const AdminPrintoutsPage = page(() => import('../pages/admin/AdminPrintoutsPage'));
const AdminPrintTemplatePage = page(() => import('../pages/admin/AdminPrintTemplatePage'));
const AdminPrintHistoryPage = page(() => import('../pages/admin/AdminPrintHistoryPage'));
const AdminReceptionBillsPage = page(() => import('../pages/admin/AdminReceptionBillsPage'));
const AdminReportsPage = page(() => import('../pages/admin/AdminReportsPage'));
const AdminAssetsPage = page(() => import('../pages/admin/AdminAssetsPage'));
const AdminAssetDetailPage = page(() => import('../pages/admin/AdminAssetDetailPage'));
const AdminExpensesPage = page(() => import('../pages/admin/AdminExpensesPage'));
const AdminEmployeesPage = page(() => import('../pages/admin/AdminEmployeesPage'));
const AdminEmployeeDetailPage = page(() => import('../pages/admin/AdminEmployeeDetailPage'));
const AdminNursesPage = page(() => import('../pages/admin/AdminNursesPage'));
const AdminMedicinesPage = page(() => import('../pages/admin/AdminMedicinesPage'));

/** Wraps a page in the access rule for its pattern (see routes/access.js). */
const guard = (pattern, element) => {
  const { roles, permission } = ruleFor(pattern);
  return roles || permission ? (
    <Allow roles={roles} permission={permission}>
      {element}
    </Allow>
  ) : (
    element
  );
};

const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    errorElement: <RouteError />,
    children: [
      { path: '/welcome', element: <Navigate to="/login" replace /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/verify-otp', element: <OtpVerificationPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'profile/edit', element: <EditProfilePage /> },

          { path: 'appointments', element: <AppointmentListPage /> },
          { path: 'appointments/new', element: guard('/appointments/new', <AppointmentFormPage />) },
          { path: 'appointments/:id', element: <AppointmentDetailPage /> },
          { path: 'appointments/:id/consultation', element: guard('/appointments/:id/consultation', <ConsultationPage />) },

          { path: 'patients', element: guard('/patients', <PatientListPage />) },
          { path: 'patients/new', element: guard('/patients/new', <PatientFormPage />) },
          { path: 'patients/:id', element: guard('/patients/:id', <PatientDetailPage />) },
          { path: 'patients/:id/edit', element: guard('/patients/:id/edit', <PatientFormPage />) },

          { path: 'doctors', element: guard('/doctors', <DoctorListPage />) },
          { path: 'doctors/new', element: guard('/doctors/new', <DoctorFormPage />) },
          { path: 'doctors/:id', element: guard('/doctors/:id', <DoctorDetailPage />) },
          { path: 'doctors/:id/edit', element: guard('/doctors/:id/edit', <DoctorFormPage />) },
          { path: 'doctors/:id/schedule', element: guard('/doctors/:id/schedule', <DoctorSchedulePage />) },

          { path: 'prescriptions', element: guard('/prescriptions', <PrescriptionListPage />) },
          { path: 'prescriptions/:id', element: guard('/prescriptions/:id', <PrescriptionDetailPage />) },
          { path: 'consultations/:consultationId/prescription', element: guard('/consultations/:consultationId/prescription', <PrescriptionEditorPage />) },

          { path: 'payments', element: guard('/payments', <ReceptionistPaymentsPage />) },
          { path: 'payments/collect', element: guard('/payments/collect', <CollectPaymentPage />) },
          { path: 'payments/:id/bill', element: guard('/payments/:id/bill', <BillPage />) },

          {
            path: 'admin',
            element: <Allow roles={ruleFor('/admin/*').roles} />,
            children: [
              { path: 'payments', element: <AdminPaymentsPage /> },
              { path: 'dues', element: <AdminDuesPage /> },
              { path: 'cash-close', element: <AdminCashClosePage /> },
              { path: 'refunds', element: <AdminRefundsPage /> },
              { path: 'patients', element: <AdminPatientsOverviewPage /> },
              { path: 'patients/:id', element: <AdminPatientRecordPage /> },
              { path: 'printouts', element: <AdminPrintoutsPage /> },
              { path: 'print-template', element: <AdminPrintTemplatePage /> },
              { path: 'print-history', element: <AdminPrintHistoryPage /> },
              { path: 'bills', element: <AdminReceptionBillsPage /> },
              { path: 'bills/:id', element: <BillPage /> },
              { path: 'reports', element: <AdminReportsPage /> },
              { path: 'assets', element: <AdminAssetsPage /> },
              { path: 'assets/:id', element: <AdminAssetDetailPage /> },
              { path: 'expenses', element: <AdminExpensesPage /> },
              { path: 'employees', element: <AdminEmployeesPage /> },
              { path: 'employees/:id', element: <AdminEmployeeDetailPage /> },
              { path: 'nurses', element: <AdminNursesPage /> },
              { path: 'medicines', element: <AdminMedicinesPage /> },
            ],
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

export default router;
