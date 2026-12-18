import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Mail, Lock, Activity } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Button, TextField } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { loginSchema } from '../../utils/validation';
import paths from '../../routes/paths';

export default function LoginPage() {
  const location = useLocation();
  const { login } = useAuth();
  const toast = useToast();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(loginSchema),
    // Coming back from registration fills in the new account's email.
    defaultValues: { email: location.state?.email || '', password: '' },
  });

  const onSubmit = async ({ email, password }) => {
    setFormError('');
    try {
      // GuestOnly redirects as soon as the session starts (routes/access.js landingPath).
      const user = await login(email, password);
      toast.success(`Welcome, ${user.name.split(' ')[0]}!`);
    } catch (e) {
      setFormError(e.message);
    }
  };

  return (
    <AuthLayout icon={Activity} title="Welcome back" subtitle="Sign in to continue to your clinic account.">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <TextField label="Email" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} error={errors.email?.message} />
        <TextField
          label="Password"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          {...register('password')}
          error={errors.password?.message}
        />
        <Link to={paths.forgotPassword} className="self-end text-sm font-medium text-primary hover:underline">
          Forgot password?
        </Link>
        {formError ? <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm whitespace-pre-line text-danger">{formError}</p> : null}
        <Button type="submit" size="lg" block loading={isSubmitting} title="Login" />
      </form>
      <p className="text-center text-sm text-ink-secondary">
        New patient?{' '}
        <Link to={paths.register} className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
