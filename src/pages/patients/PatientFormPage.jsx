import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { CalendarPlus, IndianRupee, Mail, MapPin, Phone, Save, User, UserPlus } from 'lucide-react';
import { Button, Card, DateInput, ErrorState, Modal, PageHeader, SectionHeader, Select, Spinner, TextField } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import { copyText } from '../../services/printService';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { patientSchema } from '../../utils/validation';
import { todayISO } from '../../utils/date';
import paths from '../../routes/paths';

// Same values the API accepts (Male / Female / Other).
const GENDER_OPTIONS = [
  { label: 'Female', value: 'Female' },
  { label: 'Male', value: 'Male' },
  { label: 'Other', value: 'Other' },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => ({ label: g, value: g }));

const EMPTY = {
  name: '',
  phone: '',
  email: '',
  gender: '',
  dob: '',
  bloodGroup: '',
  address: '',
  emergencyName: '',
  emergencyPhone: '',
};

/** Patient record → form values. */
const toForm = p => ({
  name: p.name || '',
  phone: p.phone || '',
  email: p.email || '',
  gender: p.gender || '',
  dob: p.dob || '',
  bloodGroup: p.bloodGroup || '',
  address: p.address || '',
  emergencyName: p.emergencyContact?.name || '',
  emergencyPhone: p.emergencyContact?.phone || '',
});

/** The temporary-password dialog closes only with OK (the password is shown once). */
const stayOpen = () => {};

/** Collect-payment link for a patient (receptionist "Save and Pay"). */
const collectUrl = (patientId, visitType) => `${paths.paymentCollect}?${new URLSearchParams({ patientId, visitType })}`;

/**
 * Admin and receptionist register a patient, or edit one (/patients/:id/edit).
 * On create the server makes the login account and, without a password,
 * returns a one-time temporary password. The email cannot be changed later.
 */
export default function PatientFormPage() {
  const { id } = useParams();
  const isEdit = id != null;
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const toast = useToast();
  const allowed = can(isEdit ? PERMISSIONS.PATIENT_EDIT : PERMISSIONS.PATIENT_CREATE);
  const canCollect = user.role === ROLES.RECEPTIONIST;
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState(null); // { patient, label, next } while the temporary password is shown

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(patientSchema), defaultValues: EMPTY });

  const { data: existing, loading, error, reload } = useAsync(
    () => (isEdit && allowed ? patientService.get(id) : Promise.resolve(null)),
    [id],
  );

  useEffect(() => {
    if (existing) reset(toForm(existing));
  }, [existing, reset]);

  const title = isEdit ? 'Edit patient' : 'Add patient';

  if (!allowed) {
    return (
      <>
        <PageHeader title={title} back />
        <ErrorState message={`You do not have access to ${isEdit ? 'edit' : 'add'} patients.`} />
      </>
    );
  }
  if (isEdit && !existing) {
    return (
      <>
        <PageHeader title={title} back />
        {loading ? <Spinner /> : <ErrorState message={error || 'Patient not found'} onRetry={reload} />}
      </>
    );
  }

  /** `pay`: receptionist "Save and Pay" goes on to collect the payment. */
  const onSubmit = async (v, pay) => {
    setFormError('');
    try {
      if (isEdit) {
        const updated = await patientService.update(id, v);
        toast.success(`${updated.name || 'Patient'} updated`);
        if (pay && canCollect) navigate(collectUrl(updated.id, 'old'));
        else navigate(-1);
        return;
      }
      const patient = await patientService.register(v);
      const label = `${patient.name || 'Patient'} added${patient.patientCode ? ` (${patient.patientCode})` : ''}`;
      const next = () =>
        pay && canCollect
          ? navigate(paths.appointmentNew({ patientId: patient.id, registration: '1' }), { replace: true })
          : navigate(paths.patient(patient.id), { replace: true });

      if (patient.temporaryPassword) {
        // The server shows this password only once.
        setCreated({ patient, label, next });
      } else {
        toast.success(label);
        next();
      }
    } catch (e) {
      setFormError(e.message || 'Could not save the patient');
    }
  };

  const submit = pay => handleSubmit(v => onSubmit(v, pay));

  return (
    <>
      <PageHeader title={title} subtitle={isEdit ? existing.patientCode || existing.name : 'New patient record'} back />
      <form
        onSubmit={e => {
          e.preventDefault();
          submit(!isEdit && canCollect)(e);
        }}
        noValidate
        className="max-w-3xl">
        <Card className="p-5">
          <SectionHeader title="Basic details" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField className="sm:col-span-2" label="Full name" icon={User} placeholder="Patient full name" {...register('name')} error={errors.name?.message} />
            <TextField label="Phone" icon={Phone} type="tel" placeholder="+91 98765 43210" {...register('phone')} error={errors.phone?.message} />
            <TextField
              label="Email"
              icon={Mail}
              type="email"
              autoComplete="off"
              placeholder="name@example.com"
              // The API does not allow changing a patient's login email.
              readOnly={isEdit}
              className={isEdit ? '[&_input]:bg-surface-alt [&_input]:text-ink-muted' : undefined}
              hint={isEdit ? 'The login email cannot be changed.' : undefined}
              {...register('email')}
              error={errors.email?.message}
            />
            <Select label="Gender" options={GENDER_OPTIONS} {...register('gender')} error={errors.gender?.message} />
            <DateInput label="Date of birth" maxDate={todayISO()} {...register('dob')} error={errors.dob?.message} />
            <Select label="Blood group" options={BLOOD_GROUPS} {...register('bloodGroup')} error={errors.bloodGroup?.message} />
            <TextField className="sm:col-span-2" label="Address" icon={MapPin} multiline placeholder="Street, Area, City" {...register('address')} error={errors.address?.message} />
          </div>

          <SectionHeader title="Emergency contact" className="mt-6" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" icon={User} placeholder="Contact full name" {...register('emergencyName')} error={errors.emergencyName?.message} />
            <TextField label="Phone" icon={Phone} type="tel" placeholder="+91 98765 43210" {...register('emergencyPhone')} error={errors.emergencyPhone?.message} />
          </div>

          {formError ? (
            <p role="alert" className="mt-4 rounded-lg bg-danger-light px-3 py-2 text-sm whitespace-pre-line text-danger">
              {formError}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {!isEdit && canCollect ? (
              <>
                <Button title="Cancel" variant="outline" onClick={() => navigate(-1)} disabled={isSubmitting} />
                <Button type="submit" title="Save & Book" icon={CalendarPlus} loading={isSubmitting} />
              </>
            ) : (
              <>
                <Button title="Cancel" variant="ghost" onClick={() => navigate(-1)} disabled={isSubmitting} />
                {canCollect ? <Button title="Save and Pay" icon={IndianRupee} variant="outline" onClick={e => submit(true)(e)} loading={isSubmitting} /> : null}
                <Button type="submit" title={isEdit ? 'Save changes' : 'Save patient'} icon={isEdit ? Save : UserPlus} loading={isSubmitting} />
              </>
            )}
          </div>
        </Card>
      </form>

      <Modal
        open={!!created}
        title={created?.label}
        onClose={stayOpen}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              title="Copy password"
              onClick={async () => {
                const ok = await copyText(created.patient.temporaryPassword);
                if (ok) toast.success('Password copied');
                else toast.error('Could not copy. Select the password and copy it.');
              }}
            />
            <Button title="OK" onClick={() => created?.next()} />
          </>
        }>
        <p className="text-sm text-ink-secondary">Temporary password</p>
        <p className="my-2 rounded-lg bg-surface-alt px-3 py-2 font-mono text-lg font-semibold select-all">{created?.patient.temporaryPassword}</p>
        <p className="text-sm text-ink-secondary">
          {created?.patient.temporaryPasswordNote || 'Share it securely. The patient must change it at first login.'}
        </p>
      </Modal>
    </>
  );
}
