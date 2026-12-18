import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { BadgeCheck, Briefcase, Camera, GraduationCap, Mail, Phone, Save, User } from 'lucide-react';
import { Avatar, Button, Card, PageHeader, TextField } from '../../components/ui';
import PhotoInput from '../../components/PhotoInput';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { ROLES } from '../../constants/roles';
import { profileEditSchema } from '../../utils/validation';
import paths from '../../routes/paths';

const EMPTY = {
  name: '',
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  registrationNumber: '',
};

export default function EditProfilePage() {
  const navigate = useNavigate();
  const { user, saveProfile } = useAuth();
  const toast = useToast();
  const isDoctor = user.role === ROLES.DOCTOR;
  const picker = useRef(null);
  const [photoUri, setPhotoUri] = useState(user.profileImage || user.profile_image || null);
  // A newly picked photo (browser File), uploaded on save.
  const [photoFile, setPhotoFile] = useState(null);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(profileEditSchema), defaultValues: EMPTY });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let record = null;
      if (isDoctor && user.doctorId) {
        record = await doctorService.get(user.doctorId).catch(() => null);
      }
      if (cancelled) return;
      reset({
        name: user.name || '',
        phone: user.phone || '',
        specialization: user.specialization || record?.specialization || '',
        qualification: user.qualification || record?.qualification || '',
        experienceYears:
          user.experienceYears != null ? String(user.experienceYears) : record?.experienceYears != null ? String(record.experienceYears) : '',
        registrationNumber: user.registrationNumber || record?.registrationNumber || '',
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [isDoctor, reset, user]);

  // Free the preview URL of a picked photo.
  useEffect(() => () => photoUri?.startsWith('blob:') && URL.revokeObjectURL(photoUri), [photoUri]);

  const pickPhoto = file => {
    setPhotoFile(file);
    setPhotoUri(URL.createObjectURL(file));
  };

  const onSubmit = async values => {
    setFormError('');
    try {
      const changes = { name: values.name.trim(), phone: values.phone.trim() };
      if (isDoctor) {
        changes.specialization = values.specialization.trim();
        changes.qualification = values.qualification.trim();
        changes.experienceYears = values.experienceYears ? Number(values.experienceYears) : '';
        changes.registrationNumber = values.registrationNumber.trim();
      }
      // Saved on the server: photo upload first, then PUT /auth/me.
      await saveProfile(changes, photoFile);
      toast.success('Profile updated');
      navigate(paths.profile);
    } catch (e) {
      setFormError(e.message || 'Could not save the profile');
    }
  };

  return (
    <>
      <PageHeader title="Edit profile" back={paths.profile} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
          <button type="button" onClick={() => picker.current?.click()} aria-label="Change profile photo" className="relative rounded-full">
            <Avatar name={user.name} uri={photoUri} size={112} />
            <span className="absolute right-1 bottom-1 rounded-full border-2 border-surface bg-primary p-1.5 text-white">
              <Camera className="size-4" />
            </span>
          </button>
          <p className="text-sm text-ink-muted">Click to change profile photo</p>
          <PhotoInput ref={picker} onPick={pickPhoto} />
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 text-base font-semibold">Contact info</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Full name" icon={User} placeholder="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} />
              <TextField label="Phone" icon={Phone} type="tel" placeholder="+91 98765 43210" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
              <TextField className="sm:col-span-2" label="Email" icon={Mail} value={user.email || ''} disabled readOnly hint="The login email cannot be changed." />
            </div>
          </Card>

          {isDoctor ? (
            <Card>
              <h2 className="mb-4 text-base font-semibold">Professional info</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Specialisation" icon={Briefcase} placeholder="Orthopedic" {...register('specialization')} error={errors.specialization?.message} />
                <TextField label="Qualification" icon={GraduationCap} placeholder="MPT" {...register('qualification')} error={errors.qualification?.message} />
                <TextField
                  label="Experience (years)"
                  icon={BadgeCheck}
                  placeholder="10"
                  inputMode="numeric"
                  {...register('experienceYears')}
                  error={errors.experienceYears?.message}
                />
                <TextField label="Registration number" placeholder="Registration number" {...register('registrationNumber')} error={errors.registrationNumber?.message} />
              </div>
            </Card>
          ) : null}

          {formError ? (
            <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" title="Cancel" to={paths.profile} />
            <Button type="submit" title="Save changes" icon={Save} loading={isSubmitting} />
          </div>
        </div>
      </form>
    </>
  );
}
