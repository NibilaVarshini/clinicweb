import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { CheckCircle2, ChevronDown, ChevronUp, Save } from 'lucide-react';
import { Button, Card, ChipFilter, ErrorState, PageHeader, Spinner, StatusBadge, TextField } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import appointmentService from '../../services/appointmentService';
import consultationService, { CONSULTATION_STATUS, toForm, vitalsToForm } from '../../services/consultationService';
import { PERMISSIONS } from '../../constants/permissions';
import { consultationSchema } from '../../utils/validation';
import { formatDate, formatTime } from '../../utils/date';

const PAIN_OPTIONS = Array.from({ length: 11 }, (_, i) => ({ label: String(i), value: String(i) }));

const errorAt = (errors, name) => name.split('.').reduce((e, key) => e?.[key], errors)?.message;

/** A card whose body can be folded away to keep the long form scannable. */
function Section({ title, hint, open, onToggle, children }) {
  return (
    <Card padded={false}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span>
          <span className="block font-semibold">{title}</span>
          {hint ? <span className="block text-xs text-ink-muted">{hint}</span> : null}
        </span>
        {open ? <ChevronUp className="size-5 text-ink-muted" /> : <ChevronDown className="size-5 text-ink-muted" />}
      </button>
      {open ? <div className="flex flex-col gap-3 border-t border-border px-4 py-4">{children}</div> : null}
    </Card>
  );
}

/**
 * The doctor's notes for one appointment: complaint, vitals, mobility
 * assessment, diagnosis and plan. Creates the consultation on first save;
 * "Complete" also completes the appointment on the server.
 */
export default function ConsultationPage() {
  const { id: appointmentId } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const allowed = can(PERMISSIONS.CONSULTATION_EDIT);
  const [busy, setBusy] = useState(null); // 'save' | 'complete'
  const [formError, setFormError] = useState('');
  const [open, setOpen] = useState({ complaint: true, vitals: true, mobility: false, plan: true });

  const { data, loading, error, reload } = useAsync(async () => {
    if (!allowed) return null;
    const appointment = await appointmentService.get(appointmentId);
    const consultation = appointment.consultation?.id ? await consultationService.get(appointment.consultation.id) : null;
    return { appointment, consultation };
  }, [appointmentId]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: yupResolver(consultationSchema), defaultValues: toForm(null) });

  useEffect(() => {
    if (!data) return;
    // A new consultation starts from the vitals the nurse recorded after check-in.
    const form = toForm(data.consultation);
    if (!data.consultation && data.appointment?.vitals) form.vitals = vitalsToForm(data.appointment.vitals);
    reset(form);
  }, [data, reset]);

  if (!allowed) {
    return (
      <>
        <PageHeader title="Consultation" back />
        <ErrorState message="Only doctors can write consultation notes." />
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageHeader title="Consultation" back />
        {loading || !error ? <Spinner /> : <ErrorState message={error} onRetry={reload} />}
      </>
    );
  }

  const { appointment, consultation } = data;
  const completed = consultation?.status === CONSULTATION_STATUS.COMPLETED;
  const toggle = key => setOpen(o => ({ ...o, [key]: !o[key] }));

  /** Creates or updates; returns the saved consultation. */
  const persist = async v => {
    if (!consultation) return consultationService.create(appointmentId, v);
    const status = consultation.status === CONSULTATION_STATUS.DRAFT ? CONSULTATION_STATUS.IN_PROGRESS : undefined;
    return consultationService.update(consultation.id, v, completed ? v.revisionReason : undefined, status);
  };

  const checkReason = v => {
    if (completed && (v.revisionReason || '').trim().length < 3) {
      setFormError('These notes are already completed. Enter a reason for the change.');
      return false;
    }
    return true;
  };

  const onSave = async v => {
    setFormError('');
    if (!checkReason(v)) return;
    setBusy('save');
    try {
      await persist(v);
      toast.success(consultation ? 'Notes updated' : 'Consultation started');
      navigate(-1);
    } catch (e) {
      setFormError(e.message || 'Could not save the notes');
      setBusy(null);
    }
  };

  const onComplete = async v => {
    setFormError('');
    if (!v.chiefComplaint.trim() && !v.diagnosis.trim()) {
      setFormError('Add at least a chief complaint or a diagnosis before completing.');
      return;
    }
    const ok = await confirm({
      title: 'Complete consultation?',
      message: 'The notes are saved and the appointment is marked completed. Later changes will need a reason.',
      confirmText: 'Complete',
    });
    if (!ok) return;
    setBusy('complete');
    try {
      const saved = await persist(v);
      await consultationService.complete(saved.id || consultation?.id);
      toast.success('Consultation completed');
      navigate(-1);
    } catch (e) {
      setFormError(e.message || 'Could not complete the consultation');
      setBusy(null);
    }
  };

  const field = (name, props) => <TextField {...register(name)} error={errorAt(errors, name)} {...props} />;

  const patientName = appointment.patient?.name || 'Patient';

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Consultation" subtitle={`${patientName} · ${formatDate(appointment.date)} ${formatTime(appointment.time)}`} back />

      <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4" noValidate>
        {consultation ? (
          <div className="flex items-center gap-3">
            <StatusBadge status={completed ? 'completed' : 'in_consultation'} label={consultation.status} />
            {consultation.version > 1 ? <span className="text-sm text-ink-muted">Version {consultation.version}</span> : null}
          </div>
        ) : null}

        <Section title="Complaint and symptoms" open={open.complaint} onToggle={() => toggle('complaint')}>
          {field('chiefComplaint', { label: 'Chief complaint', placeholder: 'e.g. Lower back pain for 2 weeks', multiline: true })}
          {field('symptoms', { label: 'Symptoms', placeholder: 'One per line', hint: 'One symptom per line.', multiline: true })}
        </Section>

        <Section title="Vitals" hint="Optional" open={open.vitals} onToggle={() => toggle('vitals')}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {field('vitals.bloodPressure', { label: 'BP (mmHg)', placeholder: '120/80' })}
            {field('vitals.pulseRate', { label: 'Pulse (bpm)', placeholder: '72', inputMode: 'numeric' })}
            {field('vitals.temperature', { label: 'Temp (°C)', placeholder: '36.8', inputMode: 'decimal' })}
            {field('vitals.weight', { label: 'Weight (kg)', placeholder: '70', inputMode: 'decimal' })}
            {field('vitals.height', { label: 'Height (cm)', placeholder: '170', inputMode: 'decimal' })}
          </div>
          <p className="text-sm font-medium text-ink-secondary">Pain level (0 none – 10 worst)</p>
          <Controller
            control={control}
            name="vitals.painLevel"
            render={({ field: { onChange, value } }) => (
              <ChipFilter options={PAIN_OPTIONS} value={value} onChange={v => onChange(v === value ? '' : v)} />
            )}
          />
          {errorAt(errors, 'vitals.painLevel') ? <p className="text-xs text-danger">{errorAt(errors, 'vitals.painLevel')}</p> : null}
        </Section>

        <Section title="Mobility assessment" hint="Physiotherapy findings" open={open.mobility} onToggle={() => toggle('mobility')}>
          <div className="grid gap-3 md:grid-cols-2">
            {field('mobility.rangeOfMotion', { label: 'Range of motion', placeholder: 'e.g. Lumbar flexion limited to 40°', multiline: true })}
            {field('mobility.gait', { label: 'Gait', placeholder: 'e.g. Antalgic gait', multiline: true })}
            {field('mobility.strength', { label: 'Strength', placeholder: 'e.g. Hip abductors 4/5', multiline: true })}
            {field('mobility.posture', { label: 'Posture', placeholder: 'e.g. Increased lumbar lordosis', multiline: true })}
            {field('mobility.specialTests', { label: 'Special tests', placeholder: 'e.g. SLR positive at 45° (R)', multiline: true })}
            {field('mobility.notes', { label: 'Other findings', multiline: true })}
          </div>
        </Section>

        <Section title="Diagnosis and plan" open={open.plan} onToggle={() => toggle('plan')}>
          {field('diagnosis', { label: 'Diagnosis', placeholder: 'e.g. Mechanical low back pain', multiline: true })}
          {field('observations', { label: 'Observations', multiline: true })}
          {field('doctorNotes', { label: 'Doctor notes', placeholder: 'Private clinical notes', multiline: true })}
          {field('recommendations', {
            label: 'Treatment recommendations',
            placeholder: 'e.g. Core strengthening, 6 sessions, review in 2 weeks',
            multiline: true,
          })}
        </Section>

        {completed
          ? field('revisionReason', {
              label: 'Reason for change',
              placeholder: 'Why are you changing completed notes?',
              hint: 'Required: the previous version is kept in the history.',
            })
          : null}

        {formError ? (
          <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="submit"
            title={consultation ? 'Save notes' : 'Start and save'}
            icon={Save}
            variant={completed ? 'filled' : 'outline'}
            loading={busy === 'save'}
            disabled={!!busy}
          />
          {!completed ? (
            <Button title="Complete consultation" icon={CheckCircle2} onClick={handleSubmit(onComplete)} loading={busy === 'complete'} disabled={!!busy} />
          ) : null}
        </div>
        <p className="text-right text-xs text-ink-muted">
          {completed ? 'Completed notes are visible to the patient.' : 'Patients see the notes after you complete the consultation.'}
        </p>
      </form>
    </div>
  );
}
