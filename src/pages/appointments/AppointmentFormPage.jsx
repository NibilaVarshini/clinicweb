import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { CalendarPlus, IndianRupee } from 'lucide-react';
import { Button, Card, DateInput, ErrorState, Field, InfoRow, PageHeader, SectionHeader, Select, Spinner, TextField } from '../../components/ui';
import TimeSlotSelector from '../../components/TimeSlotSelector';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import { createCharge } from '../../services/patientChargeService';
import { getPrintTemplate } from '../../services/billingApi';
import { REGISTRATION_CHARGE, REGISTRATION_FEE, registrationBill, registrationStatus } from '../../services/registrationFee';
import { rupees } from '../../utils/format';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { appointmentSchema, patientAppointmentSchema } from '../../utils/validation';
import { formatTime, parseISODate, todayISO } from '../../utils/date';
import { DAY_SHORT, WEEK_ORDER } from '../../utils/schedule';
import paths from '../../routes/paths';

/**
 * Book an appointment with any active doctor.
 * Admin / receptionist choose the patient (?patientId= pre-selects one);
 * a patient always books for themselves, so the patient field is hidden.
 * ?doctorId= pre-selects the doctor.
 */
export default function AppointmentFormPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.APPOINTMENT_CREATE);
  const isPatient = user.role === ROLES.PATIENT;
  const canCollectRegistration = user.role === ROLES.RECEPTIONIST;
  // Weekdays (0 = Sun) the chosen doctor works; null until loaded.
  const [workingDays, setWorkingDays] = useState(null);
  const [registration, setRegistration] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsVersion, setSlotsVersion] = useState(0);

  const { data, loading, error, reload } = useAsync(async () => {
    // Patients cannot list other patients (and do not need to).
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

  // First visit: show the registration fee until it has been paid.
  useEffect(() => {
    if (!canCollectRegistration || !selectedPatient?.id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no patient, so no registration fee
      setRegistration(null);
      return undefined;
    }
    let active = true;
    Promise.all([registrationStatus(selectedPatient.id), getPrintTemplate().catch(() => null)])
      .then(([status, template]) => {
        if (!active) return;
        setRegistration({ ...status, bill: registrationBill(template?.gstRate) });
      })
      .catch(() => active && setRegistration(null));
    return () => {
      active = false;
    };
  }, [canCollectRegistration, selectedPatient?.id]);

  // The doctor's working weekdays, so only days they work can be picked.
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
      .catch(() => active && setWorkingDays(null)); // fall back to the slot check
    return () => {
      active = false;
    };
  }, [doctorId, getValues, setValue]);

  // Free slots for the chosen doctor and date.
  useEffect(() => {
    if (!doctor || !date) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing to show until both are chosen
      setSlots([]);
      return undefined;
    }
    let active = true;
    setSlotsLoading(true);
    appointmentService
      .availableSlots(doctor, date)
      .then(result => {
        if (!active) return;
        // Past times today are not bookable.
        const now = new Date();
        const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        setSlots(date === todayISO() ? result.map(s => ({ ...s, available: s.available && s.time > nowHHMM })) : result);
      })
      .catch(e => active && setFormError(e.message || 'Could not load time slots'))
      .finally(() => active && setSlotsLoading(false));
    return () => {
      active = false;
    };
  }, [doctor, date, slotsVersion]);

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

  const changeDoctor = id => {
    setValue('doctorId', id, { shouldValidate: true });
    setValue('time', '');
    setFormError('');
  };

  const changeDate = value => {
    setFormError('');
    setValue('time', '');
    // The native date input cannot grey out weekdays, so check the pick instead.
    if (value && workingDays && !workingDays.includes(parseISODate(value).getDay())) {
      setValue('date', '');
      setError('date', { message: `${doctor?.name || 'The doctor'} does not work on ${DAY_SHORT[parseISODate(value).getDay()]}s.` });
      return;
    }
    clearErrors('date');
    setValue('date', value, { shouldValidate: !!value });
  };

  /** New patients pay the registration fee after the appointment is booked. Unpaid fees stay Pending. */
  const openRegistrationPayment = async (appointment, bookedDoctorId, patient) => {
    const status = await registrationStatus(patient.id);
    let charge = status.pending;
    if (!charge) {
      charge = await createCharge({
        patientId: patient.id,
        doctorId: bookedDoctorId,
        treatment: REGISTRATION_CHARGE,
        amount: REGISTRATION_FEE,
        note: 'Registration fee pending until the bill is collected',
      });
    }
    const query = new URLSearchParams({
      patientId: String(patient.id),
      visitType: 'new',
      chargeId: String(charge.id),
      doctorId: String(bookedDoctorId || ''),
      appointmentId: String(appointment.id),
    });
    navigate(`${paths.paymentCollect}?${query}`, { replace: true });
  };

  const onSubmit = async v => {
    setFormError('');
    setSubmitting(true);
    try {
      // Someone else may have taken the slot while this form was open.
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
      toast.success(patient ? `Booked ${patient.name} · ${formatTime(v.time)}` : `Appointment booked · ${formatTime(v.time)}`);
      const feeDue = canCollectRegistration && patient ? (await registrationStatus(patient.id)).due : false;
      if (feeDue) {
        await openRegistrationPayment(appointment, v.doctorId, patient);
        return;
      }
      navigate(paths.appointment(appointment.id), { replace: true });
    } catch (e) {
      setFormError(e.message || 'Could not book the appointment');
      setSubmitting(false);
    }
  };

  const patientOptions = data.patients.map(p => ({ label: `${p.name} · ${p.patientCode} · ${p.phone}`, value: p.id }));
  const doctorOptions = data.doctors.map(d => ({
    label: d.consultationFee ? `${d.name} — ${d.specialization} · ₹${d.consultationFee}` : `${d.name} — ${d.specialization}`,
    value: d.id,
  }));
  const workingHint = workingDays ? `Works ${WEEK_ORDER.filter(d => workingDays.includes(d)).map(d => DAY_SHORT[d]).join(', ') || 'no days yet'}` : undefined;

  return (
    <>
      <PageHeader title="Book appointment" subtitle="Schedule a visit" back />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-3">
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
            {doctor ? (
              <div className="mt-3">
                <InfoRow icon={IndianRupee} label="Consultation fee" value={doctor.consultationFee ? `₹${doctor.consultationFee}` : '—'} last />
              </div>
            ) : null}
          </Card>
          {canCollectRegistration && registration?.due && selectedPatient ? (
            <Card>
              <SectionHeader title="Registration fee" />
              <p className="mb-3 text-sm text-ink-secondary">
                {selectedPatient.name} is registering for the first time. Collect the registration fee with GST.
              </p>
              <InfoRow icon={IndianRupee} label="Registration fee" value={rupees(registration.bill.fee)} />
              <InfoRow icon={IndianRupee} label={`GST (${Math.round(registration.bill.gstRate * 100)}%)`} value={rupees(registration.bill.gst)} />
              <InfoRow icon={IndianRupee} label="Total" value={rupees(registration.bill.total)} last />
              <p className="mt-3 text-xs text-ink-muted">Book appointment opens this bill. If payment is not completed, the fee stays pending.</p>
            </Card>
          ) : null}
          {formError ? (
            <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          ) : null}
          <Button type="submit" title="Book appointment" icon={CalendarPlus} size="lg" block loading={submitting} />
        </div>
      </form>
    </>
  );
}
