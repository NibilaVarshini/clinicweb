import { CalendarPlus, UserPlus } from 'lucide-react';
import { Button } from './ui';
import useAuth from '../hooks/useAuth';
import { PERMISSIONS } from '../constants/permissions';
import paths from '../routes/paths';

/** "New patient" / "Book appointment" shortcuts, shown only to roles allowed to create them. */
export default function QuickActions() {
  const { can } = useAuth();
  const canPatient = can(PERMISSIONS.PATIENT_CREATE);
  const canAppointment = can(PERMISSIONS.APPOINTMENT_CREATE);
  if (!canPatient && !canAppointment) return null;
  return (
    <>
      {canPatient ? <Button title="New patient" icon={UserPlus} variant="soft" to={paths.patientNew} /> : null}
      {canAppointment ? <Button title="Book appointment" icon={CalendarPlus} to={paths.appointmentNew()} /> : null}
    </>
  );
}
