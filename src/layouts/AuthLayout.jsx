import { Activity, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CLINIC } from '../config/config';

/** Split screen: brand panel on wide screens, form card on the right. */
export default function AuthLayout({ icon: Icon = Activity, title, subtitle, back, children }) {
  const navigate = useNavigate();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-primary to-primary-dark p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-lg font-bold">
          <Activity className="size-6" /> {CLINIC.name}
        </div>
        <div>
          <h2 className="text-4xl leading-tight font-bold">{CLINIC.tagline}</h2>
          <p className="mt-4 max-w-md text-white/80">
            Appointments, consultations, prescriptions and billing for your physiotherapy clinic, in one place.
          </p>
        </div>
        <p className="text-sm text-white/70">
          {CLINIC.address} · {CLINIC.phone}
        </p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {back ? (
            <button
              type="button"
              onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
              className="mb-6 inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-ink">
              <ArrowLeft className="size-4" /> Back
            </button>
          ) : null}
          <span className="inline-flex rounded-xl bg-primary-light p-3 text-primary">
            <Icon className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">{title}</h1>
          {subtitle ? <p className="mt-1 text-ink-secondary">{subtitle}</p> : null}
          <div className="mt-6 flex flex-col gap-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
