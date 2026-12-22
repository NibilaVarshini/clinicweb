import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { CalendarPlus, Clock, IndianRupee } from 'lucide-react';
import { Button, Card, DateInput, ErrorState, Field, InfoRow, PageHeader, SectionHeader, Select, Spinner, Tabs, TextField } from '../../components/ui';
import TimeSlotSelector from '../../components/TimeSlotSelector';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import { createCharge } from '../../services/patientChargeService';
import { getPrintTemplate } from '../../services/billingApi';
import { feeBill, visitPaymentDue } from '../../services/registrationFee';
import { rupees } from '../../utils/format';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { appointmentSchema, patientAppointmentSchema } from '../../utils/validation';
import { formatDate, formatTime, parseISODate, todayISO } from '../../utils/date';
import { DAY_SHORT, WEEK_ORDER } from '../../utils/schedule';
import paths from '../../routes/paths';

const nowHHMM = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

/**
 * Book an appointment with any active doctor.
 * Admin / receptionist choose the patient (?patientId= pre-selects one);
 * a patient always books for themselves, so the patient field is hidden.
 * Front desk: Book now uses the current date and time and checks the patient in.
 * Scheduled asks for a date and a free slot.
 * ?doctorId= pre-selects the doctor. ?registration=1 follows Save & Book.
 */
export default function AppointmentFormPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.APPOINTMENT_CREATE);
  const isPatient = user.role === ROLES.PATIENT;
  const frontDesk = user.role === ROLES.RECEPTIONIST || user.role === ROLES.ADMIN;
  const canCollect = user.role === ROLES.RECEPTIONIST;
  const registration = params.get('registration') === '1' && canCollect;
  const [mode, setMode] = useState(frontDesk ? 'now' : 'scheduled');
  const walkIn = frontDesk && mode === 'now';
  const [workingDays, setWorkingDays] = useState(null);
  const [visitFee, setVisitFee] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsVersion, setSlotsVersion] = useState(0);

  const { data, loading, error, reload } = useAsync(async () => {
    const [patients, doctors] = await Promise.all([isPatient ? Promise.resolve([]) : patientService.list(), doctorService.list()]);
    return {
      patients: [...patients].sort((a, b) => a.name.localeCompare(b.name)),
      doctors: doctors.filter(d => d.status === 'active'),
    };
  }, [user.id]);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(isPatient ? patientAppointmentSchema : appointmentSchema),
    defaultValues: {
      patientId: isPatient ? undefined : params.get('patientId') || '',
      doctorId: params.get('doctorId') || '',
      date: '',
      time: '',
      reason: '',
    },
  });

  const doctorId = useWatch({ control, name: 'doctorId' });
  const date = useWatch({ control, name: 'date' });
  const time = useWatch({ control, name: 'time' });
  const patientId = useWatch({ control, name: 'patientId' });
  const doctor = useMemo(
    () => (data && doctorId ? data.doctors.find(d => String(d.id) === String(doctorId)) : undefined),
    [data, doctorId],
  );
  const selectedPatient = useMemo(
    () => (data?.patients && patientId ? data.patients.find(p => String(p.id) === String(patientId)) || null : null),
    [data, patientId],
  );

  useEffect(() => {
    if (!canCollect || !selectedPatient?.id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no patient, so no front-desk fee
      setVisitFee(null);
      return undefined;
    }
    let active = true;
    Promise.all([visitPaymentDue(selectedPatient.id), getPrintTemplate().catch(() => null)])
      .then(([due, template]) => {
        if (!active) return;
        setVisitFee({ ...due, bill: feeBill(due.fee, template?.gstRate) });
      })
      .catch(() => active && setVisitFee(null));
    return () => {
      active = false;
    };
  }, [canCollect, selectedPatient?.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- forget the previous doctor's days
    setWorkingDays(null);
    if (!doctorId) return undefined;
    let active = true;
    appointmentService
      .workingWeekdays(doctorId)
      .then(days => {
        if (!active) return;
        setWorkingDays(days);
        const currentDate = getValues('date');
        if (currentDate && !days.includes(parseISODate(currentDate).getDay())) {
          setValue('date', '');
          setValue('time', '');
        }
      })
      .catch(() => active && setWorkingDays(null));
    return () => {
      active = false;
    };
  }, [doctorId, getValues, setValue]);

  useEffect(() => {
    if (walkIn || !doctor || !date) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- walk-in does not use slots
      setSlots([]);
      return undefined;
    }
    let active = true;
    setSlotsLoading(true);
    appointmentService
      .availableSlots(doctor, date)
      .then(result => {
        if (!active) return;
        const current = nowHHMM();
        setSlots(date === todayISO() ? result.map(s => ({ ...s, available: s.available && s.time > current })) : result);
      })
      .catch(e => active && setFormError(e.message || 'Could not load time slots'))
      .finally(() => active && setSlotsLoading(false));
    return () => {
      active = false;
    };
  }, [doctor, date, slotsVersion, walkIn]);

  if (!allowed) {
    return (
      <>
        <PageHeader title="Book appointment" back />
        <ErrorState message="You do not have access to book appointments." />
      </>
    );
  }
  if (loading && !data) {
    return (
      <>
        <PageHeader title="Book appointment" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Book appointment" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const changeMode = value => {
    setMode(value);
    setFormError('');
    clearErrors(['date', 'time']);
    setValue('date', '');
    setValue('time', '');
  };

  const changeDoctor = id => {
    setValue('doctorId', id, { shouldValidate: true });
    setValue('time', '');
    setFormError('');
  };

  const changeDate = value => {
    setFormError('');
    setValue('time', '');
    if (value && workingDays && !workingDays.includes(parseISODate(value).getDay())) {
      setValue('date', '');
      setError('date', { message: `${doctor?.name || 'The doctor'} does not work on ${DAY_SHORT[parseISODate(value).getDay()]}s.` });
      return;
    }
    clearErrors('date');
    setValue('date', value, { shouldValidate: !!value });
  };

  /** Receptionist collects the registration fee, or Rs 50 on a later visit. Unpaid fees stay Pending. */
  const openVisitPayment = async (appointment, bookedDoctorId, patient) => {
    const due = await visitPaymentDue(patient.id);
    let charge = due.pending;
    if (!charge) {
      charge = await createCharge({
        patientId: patient.id,
        doctorId: bookedDoctorId,
        treatment: due.treatment,
        amount: due.fee,
        note: `${due.treatment} pending until the bill is collected`,
      });
    }
    const query = new URLSearchParams({
      patientId: String(patient.id),
      visitType: due.kind === 'registration' ? 'new' : 'old',
      chargeId: String(charge.id),
      doctorId: String(bookedDoctorId || ''),
      appointmentId: String(appointment.id),
    });
    navigate(`${paths.paymentCollect}?${query}`, { replace: true });
  };

  const finishBooking = async (appointment, values, patient) => {
    toast.success(
      walkIn
        ? `Checked in ${patient?.name || 'patient'} · ${formatTime(appointment.time)}`
        : patient
          ? `Booked ${patient.name} · ${formatTime(appointment.time)}`
          : `Appointment booked · ${formatTime(appointment.time)}`,
    );
    if (canCollect && patient) {
      await openVisitPayment(appointment, values.doctorId, patient);
      return;
    }
    navigate(paths.appointment(appointment.id), { replace: true });
  };

  const bookWalkIn = async values => {
    if (!values.patientId) {
      setError('patientId', { message: 'Select a patient' });
      return;
    }
    if (!values.doctorId) {
      setError('doctorId', { message: 'Select a doctor' });
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const appointment = await appointmentService.book({
        patientId: values.patientId,
        doctorId: values.doctorId,
        reason: values.reason,
        walkIn: true,
      });
      const patient = data.patients.find(p => String(p.id) === String(values.patientId));
      await finishBooking(appointment, values, patient);
    } catch (e) {
      setFormError(e.message || 'Could not book the appointment');
      setSubmitting(false);
    }
  };

  const onSubmit = async v => {
    setFormError('');
    setSubmitting(true);
    try {
      const fresh = await appointmentService.availableSlots(doctor, v.date);
      if (!fresh.some(s => s.time === v.time && s.available)) {
        setFormError(`${formatTime(v.time)} was just booked. Please pick another slot.`);
        setValue('time', '');
        setSlotsVersion(n => n + 1);
        setSubmitting(false);
        return;
      }
      const appointment = await appointmentService.book({
        patientId: isPatient ? undefined : v.patientId,
        doctorId: v.doctorId,
        date: v.date,
        time: v.time,
        reason: v.reason,
      });
      const patient = isPatient ? null : data.patients.find(p => String(p.id) === String(v.patientId));
      await finishBooking(appointment, v, patient);
    } catch (e) {
      setFormError(e.message || 'Could not book the appointment');
      setSubmitting(false);
    }
  };

  const patientOptions = data.patients.map(p => ({ label: `${p.name} · ${p.patientCode} · ${p.phone}`, value: p.id }));
  const doctorOptions = data.doctors.map(d => ({
    label: `${d.name} — ${d.specialization}`,
    value: d.id,
  }));
  const workingHint = workingDays ? `Works ${WEEK_ORDER.filter(d => workingDays.includes(d)).map(d => DAY_SHORT[d]).join(', ') || 'no days yet'}` : undefined;
  const currentTime = nowHHMM();

  return (
    <>
      <PageHeader
        title="Book appointment"
        subtitle={registration ? 'Confirm the visit, then collect the fee.' : walkIn ? 'Walk-in' : 'Schedule a visit'}
        back
      />
      {frontDesk ? (
        <Tabs
          tabs={[
            { value: 'now', label: 'Book now' },
            { value: 'scheduled', label: 'Scheduled' },
          ]}
          value={mode}
          onChange={changeMode}
        />
      ) : null}
      <form
        onSubmit={walkIn ? e => { e.preventDefault(); bookWalkIn(getValues()); } : handleSubmit(onSubmit)}
        noValidate
        className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <SectionHeader title={isPatient ? 'Doctor' : 'Who'} />
            <div className="grid gap-4 sm:grid-cols-2">
              {isPatient ? null : (
                <Select
                  label="Patient"
                  value={patientId ?? ''}
                  options={patientOptions}
                  onValueChange={v => setValue('patientId', v, { shouldValidate: true })}
                  placeholder="Select patient"
                  error={errors.patientId?.message}
                />
              )}
              <Select
                label="Doctor"
                value={doctorId}
                options={doctorOptions}
                onValueChange={changeDoctor}
                placeholder="Select doctor"
                error={errors.doctorId?.message}
              />
            </div>
          </Card>

          {walkIn ? (
            <Card>
              <SectionHeader title="When" />
              <InfoRow icon={Clock} label="Today · now" value={`${formatDate(todayISO())} · ${formatTime(currentTime)}`} last />
              <p className="mt-2 text-sm text-ink-muted">
                Book now confirms the appointment at the current date and time and checks the patient in.
              </p>
            </Card>
          ) : (
            <Card>
              <SectionHeader title="When" />
              <DateInput
                className="sm:max-w-xs"
                label="Date"
                value={date}
                onChange={e => changeDate(e.target.value)}
                minDate={todayISO()}
                disabled={!doctor}
                hint={doctor ? workingHint : 'Select a doctor first'}
                error={errors.date?.message}
              />
              <Field label="Time" error={errors.time?.message} className="mt-4">
                {() =>
                  doctor && date ? (
                    <TimeSlotSelector
                      slots={slots}
                      value={time}
                      onChange={v => setValue('time', v, { shouldValidate: true })}
                      loading={slotsLoading}
                      emptyText={`${doctor.name} is not available on this day.`}
                    />
                  ) : (
                    <p className="text-sm text-ink-muted">Choose a doctor and date to see free slots.</p>
                  )
                }
              </Field>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <SectionHeader title="Details" />
            <TextField
              label="Reason for visit (optional)"
              {...register('reason')}
              placeholder="e.g. Knee pain follow-up"
              multiline
              error={errors.reason?.message}
            />
          </Card>
          {canCollect && visitFee && selectedPatient ? (
            <Card>
              <SectionHeader title={visitFee.kind === 'registration' ? 'Registration fee' : 'Visit fee'} />
              <p className="mb-3 text-sm text-ink-secondary">
                {visitFee.kind === 'registration'
                  ? `${selectedPatient.name} is registering for the first time. Collect the registration fee with GST.`
                  : `${selectedPatient.name} has already registered. Collect the return-visit fee with GST.`}
              </p>
              <InfoRow icon={IndianRupee} label={visitFee.treatment} value={rupees(visitFee.bill.fee)} />
              <InfoRow icon={IndianRupee} label={`GST (${Math.round(visitFee.bill.gstRate * 100)}%)`} value={rupees(visitFee.bill.gst)} />
              <InfoRow icon={IndianRupee} label="Total" value={rupees(visitFee.bill.total)} last />
              <p className="mt-3 text-xs text-ink-muted">Booking opens this bill. If payment is not completed, the fee stays pending.</p>
            </Card>
          ) : null}
          {formError ? (
            <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          ) : null}
          <Button
            type="submit"
            title={walkIn ? 'Confirm and check in' : 'Book appointment'}
            icon={CalendarPlus}
            size="lg"
            block
            loading={submitting}
          />
        </div>
      </form>
    </>
  );
}
