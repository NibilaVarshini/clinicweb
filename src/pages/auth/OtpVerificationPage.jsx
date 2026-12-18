import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { ShieldCheck } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Button, TextField } from '../../components/ui';
import * as authService from '../../services/authService';
import useToast from '../../hooks/useToast';
import { otpSchema } from '../../utils/validation';
import paths from '../../routes/paths';

const RESEND_SECONDS = 30;

export default function OtpVerificationPage() {
  const { state } = useLocation();
  const email = state?.email;
  const navigate = useNavigate();
  const toast = useToast();
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(otpSchema), defaultValues: { otp: '' } });

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  if (!email) return <Navigate to={paths.forgotPassword} replace />;

  const onSubmit = async ({ otp }) => {
    try {
      const resetToken = await authService.verifyOtp(email, otp);
      navigate(paths.resetPassword, { state: { email, resetToken } });
    } catch (e) {
      toast.error(e.message);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await authService.requestPasswordReset(email);
      toast.success('A new code is on its way');
      setSeconds(RESEND_SECONDS);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout icon={ShieldCheck} title="Verify your email" subtitle={`Enter the 6-digit code sent to ${email}.`} back={paths.forgotPassword}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <TextField
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="[&_input]:text-center [&_input]:text-xl [&_input]:tracking-[0.5em]"
          {...register('otp')}
          error={errors.otp?.message}
        />
        <Button type="submit" size="lg" block loading={isSubmitting} title="Verify" />
      </form>
      <p className="text-center text-sm text-ink-secondary">
        Didn't get it?{' '}
        {seconds > 0 ? (
          <span>Resend in {seconds}s</span>
        ) : (
          <button type="button" onClick={resend} disabled={resending} className="font-semibold text-primary hover:underline">
            Resend code
          </button>
        )}
      </p>
    </AuthLayout>
  );
}
