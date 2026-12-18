import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Mail, Lock, Phone, User, UserPlus } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Button, TextField, Select, DateInput } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { registerSchema } from '../../utils/validation';
import { todayISO } from '../../utils/date';
import paths from '../../routes/paths';

const GENDERS = [
  { label: 'Female', value: 'female' },
  { label: 'Male', value: 'male' },
  { label: 'Other', value: 'other' },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register: signUp } = useAuth();
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', gender: '', dateOfBirth: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async values => {
    setFormError('');
    try {
      const { signedIn, user } = await signUp(values);
      if (signedIn) {
        // GuestOnly sends the new patient to their home page.
        toast.success(`Welcome, ${user.name.split(' ')[0]}!`);
        return;
      }
      toast.success('Account created. Please sign in.');
      navigate(paths.login, { state: { email: values.email.trim().toLowerCase() } });
    } catch (e) {
      setFormError(e.message);
    }
  };

  return (
    <AuthLayout icon={UserPlus} title="Create your account" subtitle="Register as a patient to book visits and follow your treatment." back={paths.login}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <TextField label="Full name" icon={User} autoComplete="name" {...register('name')} error={errors.name?.message} />
        <TextField label="Email" icon={Mail} type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
        <TextField label="Phone" icon={Phone} type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Gender" options={GENDERS} {...register('gender')} error={errors.gender?.message} />
          <DateInput label="Date of birth" maxDate={todayISO()} {...register('dateOfBirth')} error={errors.dateOfBirth?.message} />
        </div>
        <TextField label="Password" icon={Lock} type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} hint="At least 8 characters with an uppercase letter and a number." />
        <TextField label="Confirm password" icon={Lock} type="password" autoComplete="new-password" {...register('confirmPassword')} error={errors.confirmPassword?.message} />
        {formError ? <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm whitespace-pre-line text-danger">{formError}</p> : null}
        <Button type="submit" size="lg" block loading={isSubmitting} title="Create account" />
      </form>
      <p className="text-center text-sm text-ink-secondary">
        Already have an account?{' '}
        <Link to={paths.login} className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
