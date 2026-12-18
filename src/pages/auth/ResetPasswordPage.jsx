import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Lock, LockKeyhole } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Button, TextField } from '../../components/ui';
import * as authService from '../../services/authService';
import useToast from '../../hooks/useToast';
import { resetPasswordSchema } from '../../utils/validation';
import paths from '../../routes/paths';

export default function ResetPasswordPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(resetPasswordSchema), defaultValues: { password: '', confirmPassword: '' } });

  if (!state?.resetToken) return <Navigate to={paths.forgotPassword} replace />;

  const onSubmit = async ({ password, confirmPassword }) => {
    try {
      await authService.resetPassword(state.resetToken, password, confirmPassword);
      toast.success('Password updated. Please sign in.');
      navigate(paths.login, { replace: true, state: { email: state.email } });
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <AuthLayout icon={LockKeyhole} title="Create new password" subtitle="Use at least 8 characters with an uppercase letter and a number.">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <TextField label="New password" icon={Lock} type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} />
        <TextField label="Confirm password" icon={Lock} type="password" autoComplete="new-password" {...register('confirmPassword')} error={errors.confirmPassword?.message} />
        <Button type="submit" size="lg" block loading={isSubmitting} title="Reset password" />
      </form>
    </AuthLayout>
  );
}
