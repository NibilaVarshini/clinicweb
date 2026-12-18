import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { BadgeCheck, Briefcase, GraduationCap, IndianRupee, KeyRound, Mail, Phone, Save, Stethoscope, User, UserPlus } from 'lucide-react';
import { Button, Card, ErrorState, Modal, PageHeader, SectionHeader, Spinner, TextField } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { copyText } from '../../services/printService';
import { PERMISSIONS } from '../../constants/permissions';
import { doctorSchema } from '../../utils/validation';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  registrationNumber: '',
  consultationFee: '',
};

/** Doctor record → form values. */
const toForm = d => ({
  name: d.name || '',
  email: d.email || '',
  phone: d.phone || '',
  specialization: d.specialization || '',
  qualification: d.qualification || '',
  experienceYears: d.experienceYears != null ? String(d.experienceYears) : '',
  registrationNumber: d.registrationNumber || '',
  consultationFee: d.consultationFee != null && d.consultationFee !== '' ? String(Number(d.consultationFee)) : '',
});

/**
 * Admin creates a doctor login account, or edits one (/doctors/:id/edit).
 * On create the server generates a temporary password, returns it once and
 * the doctor must change it at first login.
 */
export default function DoctorFormPage() {
  const { id } = useParams();
  const isEdit = id != null;
  const navigate = useNavigate();
  const { can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.DOCTOR_MANAGE);
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(doctorSchema), defaultValues: EMPTY });

  const { data: existing, loading, error, reload } = useAsync(
    () => (isEdit && allowed ? doctorService.get(id) : Promise.resolve(null)),
    [id],
  );

  useEffect(() => {
    if (existing) reset(toForm(existing));
  }, [existing, reset]);

  const title = isEdit ? 'Edit doctor' : 'Add doctor';

  if (!allowed) {
    return (
      <>
        <PageHeader title={title} back />
        <ErrorState message="Only an admin can manage doctors." />
      </>
    );
  }
  if (isEdit && !existing) {
    return (
      <>
        <PageHeader title={title} back />
        {loading ? <Spinner /> : <ErrorState message={error || 'Doctor not found'} onRetry={reload} />}
      </>
    );
  }

  const onSubmit = async v => {
    setFormError('');
    try {
      if (isEdit) {
        const doctor = await doctorService.update(id, v);
        toast.success(`${doctor.name || 'Doctor'} updated`);
        navigate(-1);
      } else {
        // The server shows the temporary password only once.
        setCreated(await doctorService.register(v));
      }
    } catch (e) {
      setFormError(e.message || 'Could not save the doctor');
    }
  };

  const field = (name, props) => <TextField {...register(name)} error={errors[name]?.message} {...props} />;

  return (
    <>
      <PageHeader title={title} subtitle={isEdit ? existing.name : 'New doctor account'} back />
      <Card className="max-w-3xl">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <SectionHeader title="Account" className="mb-0" />
          <div className="grid gap-4 sm:grid-cols-2">
            {field('name', { label: 'Full name', icon: User, placeholder: 'Dr. full name', className: 'sm:col-span-2' })}
            {field('email', {
              label: 'Email',
              icon: Mail,
              type: 'email',
              autoComplete: 'off',
              placeholder: 'doctor@example.com',
              hint: isEdit ? 'This is the doctor’s login email.' : undefined,
            })}
            {field('phone', { label: 'Phone', icon: Phone, type: 'tel', placeholder: '+91 98765 43210' })}
          </div>

          <SectionHeader title="Professional details" className="mt-2 mb-0" />
          <div className="grid gap-4 sm:grid-cols-2">
            {field('specialization', { label: 'Specialization', icon: Stethoscope, placeholder: 'e.g. Orthopaedic physiotherapy' })}
            {field('qualification', { label: 'Qualification', icon: GraduationCap, placeholder: 'e.g. BPT, MPT' })}
            {field('registrationNumber', { label: 'Registration number', icon: BadgeCheck, placeholder: 'Council registration no.' })}
            {field('experienceYears', { label: 'Experience (years)', icon: Briefcase, placeholder: '0', inputMode: 'numeric' })}
            {field('consultationFee', { label: 'Consultation fee', icon: IndianRupee, placeholder: '500', inputMode: 'decimal' })}
          </div>

          {isEdit ? null : (
            <p className="text-sm text-ink-muted">
              A temporary password is generated and shown once after saving. The doctor changes it at first login.
            </p>
          )}
          {formError ? (
            <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" title="Cancel" onClick={() => navigate(-1)} />
            <Button type="submit" title={isEdit ? 'Save changes' : 'Save doctor'} icon={isEdit ? Save : UserPlus} loading={isSubmitting} />
          </div>
        </form>
      </Card>

      <Modal
        open={!!created}
        onClose={() => {}}
        title={`${created?.name || 'Doctor'} added`}
        footer={<Button title="OK" onClick={() => navigate(-1)} />}>
        {created?.temporaryPassword ? (
          <div className="flex flex-col gap-3 text-sm">
            <p>
              Login email: <span className="font-semibold">{created.email}</span>
            </p>
            <div className="flex items-center gap-2 rounded-lg bg-surface-alt px-3 py-2">
              <KeyRound className="size-4 text-ink-muted" />
              <span className="flex-1 font-mono text-base font-semibold">{created.temporaryPassword}</span>
              <Button
                size="sm"
                variant="outline"
                title="Copy"
                onClick={async () =>
                  (await copyText(created.temporaryPassword)) ? toast.success('Password copied') : toast.error('Could not copy; select it instead')
                }
              />
            </div>
            <p className="text-ink-secondary">
              {created.temporaryPasswordNote || 'Share it securely. The doctor must change it at first login.'}
            </p>
          </div>
        ) : (
          <p className="text-sm">The doctor account was created.</p>
        )}
      </Modal>
    </>
  );
}
