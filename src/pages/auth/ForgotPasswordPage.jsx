import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Mail, KeyRound } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Button, TextField } from '../../components/ui';
import * as authService from '../../services/authService';
import useToast from '../../hooks/useToast';
import { forgotPasswordSchema } from '../../utils/validation';
import paths from '../../routes/paths';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    try {
      await authService.requestPasswordReset(email);
      toast.success('Verification code sent');
      navigate(paths.verifyOtp, { state: { email: email.trim() } });
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <AuthLayout icon={KeyRound} title="Forgot password?" subtitle="Enter the email linked to your account and we'll send you a verification code." back={paths.login}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <TextField label="Email" icon={Mail} type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
        <Button type="submit" size="lg" block loading={isSubmitting} title="Send code" />
      </form>
    </AuthLayout>
  );
}
