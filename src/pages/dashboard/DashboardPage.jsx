import { Navigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { ROLES } from '../../constants/roles';
import { homePath } from '../../routes/access';
import AdminDashboard from './AdminDashboard';
import DoctorDashboard from './DoctorDashboard';
import ReceptionistDashboard from './ReceptionistDashboard';
import PatientHome from './PatientHome';

/** Home page: each role's dashboard (mobile: the Dashboard / Home tab). */
export default function DashboardPage() {
  const { user } = useAuth();
  switch (user?.role) {
    case ROLES.ADMIN:
      return <AdminDashboard />;
    case ROLES.DOCTOR:
      return <DoctorDashboard />;
    case ROLES.RECEPTIONIST:
      return <ReceptionistDashboard />;
    case ROLES.PATIENT:
      return <PatientHome />;
    default:
      // Nurses have no dashboard (their first tab is Appointments); any other role goes to its home page.
      return <Navigate to={homePath(user)} replace />;
  }
}
