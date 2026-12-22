import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CalendarX,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  NotebookPen,
  Pencil,
  Pill,
  ShieldAlert,
  Stethoscope,
  UserCheck,
  UserX,
} from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, InfoRow, PageHeader, SectionHeader, Spinner, StatusBadge, cx } from '../../components/ui';
import PatientAssessmentSections from '../../components/PatientAssessmentSections';
import VisitVitals from '../../components/VisitVitals';
import PatientCard from '../../components/PatientCard';
import DoctorCard from '../../components/DoctorCard';
import ConsultationTimeline from '../../components/ConsultationTimeline';
import PrescriptionCard from '../../components/PrescriptionCard';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import useDetail from '../../hooks/useDetail';
import appointmentService from '../../services/appointmentService';
import consultationService, { CONSULTATION_STATUS, toForm } from '../../services/consultationService';
import prescriptionService from '../../services/prescriptionService';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import { PERMISSIONS } from '../../constants/permissions';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { ROLES } from '../../constants/roles';
import { formatDate, formatTime, todayISO } from '../../utils/date';
import paths from '../../routes/paths';

/** Statuses a patient may still cancel (the server also enforces a cut-off before the start time). */
const PATIENT_CANCELLABLE = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

/** Visits where the doctor has not finished yet: the front desk waits before billing. */
const AWAITING_DOCTOR = [APPOINTMENT_STATUS.WAITING, APPOINTMENT_STATUS.IN_CONSULTATION];

/** Collect page for this visit: consultation fee + the visit's prescribed medicines. */
const visitCollectUrl = appointment =>
  `${paths.paymentCollect}?${new URLSearchParams({
    patientId: appointment.patientId,
    visitType: 'old',
    doctorId: appointment.doctorId,
    appointmentId: appointment.id,
  })}`;

/** Appointment statuses the server accepts a consultation for. */
const CONSULTABLE = [APPOINTMENT_STATUS.WAITING, APPOINTMENT_STATUS.IN_CONSULTATION, APPOINTMENT_STATUS.COMPLETED];
const AWAITING_CHECK_IN = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

/** Roles that may open a doctor's page (see routes/router.jsx). */
const DOCTOR_PAGE_ROLES = [ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR, ROLES.PATIENT];

/** True once the visit's start time has passed (No Show is only allowed then; the server checks too). */
const hasStarted = appointment => {
  if (!appointment.date || !appointment.time) return false;
  const start = new Date(`${appointment.date}T${appointment.time}:00`);
  return !Number.isNaN(start.getTime()) && start.getTime() <= Date.now();
};

const consultationBadge = status =>
  status === CONSULTATION_STATUS.COMPLETED ? 'completed' : status === CONSULTATION_STATUS.DRAFT ? 'pending' : 'in_consultation';

const Hint = ({ children, className }) => <p className={cx('text-sm text-ink-muted', className)}>{children}</p>;

function Section({ title, children }) {
  return (
    <section>
      <SectionHeader title={title} />
      {children}
    </section>
  );
}

export default function AppointmentDetailPage() {
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const [cancelling, setCancelling] = useState(false);
  const [statusBusy, setStatusBusy] = useState(null); // 'checkIn' | 'confirm' | 'noShow'
  const [completing, setCompleting] = useState(false);
  const isPatient = user.role === ROLES.PATIENT;

  // The server only returns appointments the user may see (404 otherwise),
  // and includes the patient and doctor.
  const { data, loading, error, reload } = useDetail(async id => {
    const appointment = await appointmentService.get(id);
    // Patients only receive a consultation once it is completed. A failed load
    // must not hide the appointment itself.
    const consultation = appointment.consultation?.id ? await consultationService.get(appointment.consultation.id).catch(() => null) : null;

    const patientId = appointment.patient?.id || appointment.patientId;
    const canSeeClinical = user.role === ROLES.DOCTOR || user.role === ROLES.ADMIN;
    const [patientRecord, consultations, prescriptions, doctors] = await Promise.all([
      patientId ? patientService.get(patientId).catch(() => appointment.patient || null) : Promise.resolve(appointment.patient || null),
      canSeeClinical && patientId ? consultationService.listByPatient(patientId).catch(() => []) : Promise.resolve([]),
      canSeeClinical && patientId ? prescriptionService.listByPatient(patientId).catch(() => []) : Promise.resolve([]),
      canSeeClinical ? doctorService.list().catch(() => []) : Promise.resolve([]),
    ]);

    return {
      appointment,
      consultation,
      patient: patientRecord || appointment.patient,
      doctor: appointment.doctor,
      consultations,
      prescriptions,
      doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])),
    };
  });

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Appointment" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Appointment" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const { appointment, consultation, patient, doctor, consultations = [], prescriptions = [], doctorsById = {} } = data;
  const isDoctorView = user.role === ROLES.DOCTOR;
  const isNurse = user.role === ROLES.NURSE;
  // Vitals: the nurse records them after check-in, before the consultation starts
  // (the server enforces this); afterwards the doctor adjusts them in the notes.
  const vitals = appointment.vitals;
  const consultationStarted = !!(appointment.consultation || consultation);
  const canEditVitals = can(PERMISSIONS.VITALS_EDIT) && appointment.status === APPOINTMENT_STATUS.WAITING && !consultationStarted;
  const showVitals =
    (isNurse || isDoctorView || user.role === ROLES.ADMIN) &&
    (!!vitals || CONSULTABLE.includes(appointment.status) || (isNurse && AWAITING_CHECK_IN.includes(appointment.status)));
  let vitalsLockedHint = '';
  if (isNurse && !canEditVitals) {
    vitalsLockedHint = AWAITING_CHECK_IN.includes(appointment.status)
      ? 'Vitals can be recorded once the front desk checks the patient in.'
      : consultationStarted
        ? 'The consultation has started. The doctor updates vitals in the consultation notes.'
        : '';
  }
  const saveVitals = async values => {
    await appointmentService.saveVitals(appointment.id, values);
    toast.success('Vitals saved');
    reload();
  };
  const medicalHistory = patient?.medicalHistory || [];
  const allergies = patient?.allergies || [];
  const documents = patient?.documents || [];
  const notes = consultations
    .map(c => ({
      id: c.id,
      date: c.date,
      text: [c.doctorNotes, c.observations, c.recommendations].filter(Boolean).join(' · '),
    }))
    .filter(n => n.text);
  if (consultation?.doctorNotes && !notes.some(n => n.id === consultation.id)) {
    notes.unshift({ id: consultation.id, date: consultation.date, text: consultation.doctorNotes });
  }
  const canCancel = isPatient && PATIENT_CANCELLABLE.includes(appointment.status);
  // Admin may document any visit; a doctor only their own (the server checks too).
  const canWriteNotes =
    can(PERMISSIONS.CONSULTATION_EDIT) && (user.role === ROLES.ADMIN || (user.doctorId != null && String(user.doctorId) === appointment.doctorId));
  const canWriteRx = canWriteNotes && can(PERMISSIONS.PRESCRIPTION_EDIT);
  const rx = consultation?.prescription;
  const openNotes = () => navigate(paths.consultation(appointment.id));
  // Same rule as the notes screen: something clinical must be written before completing.
  const hasClinicalNotes = !!(consultation?.chiefComplaint?.trim() || consultation?.diagnosis?.trim());

  /** Completes the consultation; the server also completes the appointment, which opens billing at the front desk. */
  const completeConsultation = async () => {
    if (completing || !consultation || !hasClinicalNotes) return;
    const ok = await confirm({
      title: 'Complete consultation?',
      message: 'The appointment is marked completed and the front desk can collect the fee. Later changes to the notes will need a reason.',
      confirmText: 'Complete',
    });
    if (!ok) return;
    setCompleting(true);
    try {
      // A draft is moved to In Progress first, as the notes screen does.
      if (consultation.status === CONSULTATION_STATUS.DRAFT) {
        await consultationService.update(consultation.id, toForm(consultation), undefined, CONSULTATION_STATUS.IN_PROGRESS);
      }
      await consultationService.complete(consultation.id);
      toast.success('Consultation completed');
    } catch (e) {
      toast.error(e.message || 'Could not complete the consultation');
    } finally {
      setCompleting(false);
      reload();
    }
  };
  const openRx = () => navigate(paths.prescription(rx.id));
  const editRx = () => navigate(paths.prescriptionEdit(consultation.id));

  // Front desk workflow (server rules): Booked -> Confirmed (staff, own doctor) ->
  // Checked In (staff, from the visit day); No Show (staff, own doctor) after the start time.
  const isStaff = user.role === ROLES.ADMIN || user.role === ROLES.RECEPTIONIST;
  const isOwnDoctor = user.role === ROLES.DOCTOR && user.doctorId != null && String(user.doctorId) === appointment.doctorId;
  const awaitingCheckIn = AWAITING_CHECK_IN.includes(appointment.status);
  const onVisitDay = !!appointment.date && appointment.date <= todayISO();
  const canCheckIn = isStaff && awaitingCheckIn && onVisitDay;
  const canConfirm = (isStaff || isOwnDoctor) && appointment.status === APPOINTMENT_STATUS.PENDING;
  const canNoShow = (isStaff || isOwnDoctor) && awaitingCheckIn && hasStarted(appointment);
  const showFrontDesk = canCheckIn || canConfirm || canNoShow || (isStaff && awaitingCheckIn);
  // Fees are collected only after the doctor completes the consultation
  // (completing it marks the appointment completed on the server).
  const canBill = isStaff && !!appointment.patientId && appointment.status === APPOINTMENT_STATUS.COMPLETED;
  const billingPending = isStaff && !!appointment.patientId && AWAITING_DOCTOR.includes(appointment.status);

  const runStatus = async (key, action, message) => {
    if (statusBusy) return;
    setStatusBusy(key);
    try {
      await action();
      toast.success(message);
    } catch (e) {
      toast.error(e.message || 'Could not update the appointment');
    } finally {
      setStatusBusy(null);
      // Also after a failure: a Booked check-in may have been confirmed before the second step failed.
      reload();
    }
  };

  const checkIn = () => runStatus('checkIn', () => appointmentService.checkIn(appointment.id, appointment.status), 'Patient checked in');

  const confirmVisit = () =>
    runStatus('confirm', () => appointmentService.setStatus(appointment.id, APPOINTMENT_STATUS.CONFIRMED), 'Appointment confirmed');

  const markNoShow = async () => {
    const ok = await confirm({
      title: 'Mark as no show?',
      message: `${appointment.patient?.name || 'The patient'} did not come for the visit at ${formatTime(appointment.time)}.`,
      confirmText: 'Mark no show',
      destructive: true,
    });
    if (!ok) return;
    runStatus('noShow', () => appointmentService.setStatus(appointment.id, APPOINTMENT_STATUS.NO_SHOW), 'Marked as no show');
  };

  const cancel = async () => {
    const ok = await confirm({
      title: 'Cancel appointment?',
      message: `Your visit on ${formatDate(appointment.date)} at ${formatTime(appointment.time)} will be cancelled.`,
      confirmText: 'Cancel appointment',
      cancelText: 'Keep it',
      destructive: true,
    });
    if (!ok) return;
    setCancelling(true);
    try {
      await appointmentService.cancel(appointment.id, 'Cancelled by the patient from the app');
      toast.success('Appointment cancelled');
      reload();
    } catch (e) {
      toast.error(e.message || 'Could not cancel the appointment');
    } finally {
      setCancelling(false);
    }
  };

  const busyOther = key => !!statusBusy && statusBusy !== key;

  return (
    <>
      <PageHeader
        title="Appointment"
        subtitle={formatDate(appointment.date)}
        back
        actions={
          canCancel ? <Button title="Cancel appointment" icon={CalendarX} variant="danger-soft" onClick={cancel} loading={cancelling} /> : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <StatusBadge status={appointment.status} />
              <p className="mt-2 text-lg font-bold">{appointment.reason || 'Appointment'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 text-primary" /> {formatDate(appointment.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4 text-primary" />
                {formatTime(appointment.time)}
                {appointment.endTime ? ` – ${formatTime(appointment.endTime)}` : ''}
              </span>
            </div>
          </Card>

          <Section title="Details">
            <Card>
              <InfoRow icon={FileText} label="Reason" value={appointment.reason || '—'} />
              <InfoRow icon={IndianRupee} label="Fee" value={appointment.fee ? `₹${appointment.fee}` : '—'} />
              {appointment.cancellationReason ? <InfoRow label="Cancellation reason" value={appointment.cancellationReason} /> : null}
              <InfoRow label="Booked on" value={appointment.createdAt ? formatDate(appointment.createdAt) : '—'} last />
            </Card>
          </Section>

          {showVitals ? (
            <Section title="Vitals">
              <VisitVitals vitals={vitals} canEdit={canEditVitals} onSave={saveVitals} lockedHint={vitalsLockedHint} />
            </Section>
          ) : null}

          {showFrontDesk ? (
            <Section title="Front desk">
              <Card className="flex flex-col gap-3">
                {isStaff && awaitingCheckIn && !onVisitDay ? <Hint>Check-in opens on the day of the visit.</Hint> : null}
                <div className="flex flex-wrap gap-2">
                  {canCheckIn ? (
                    <Button title="Check in" icon={UserCheck} onClick={checkIn} loading={statusBusy === 'checkIn'} disabled={busyOther('checkIn')} />
                  ) : null}
                  {canConfirm ? (
                    <Button title="Confirm" variant="outline" onClick={confirmVisit} loading={statusBusy === 'confirm'} disabled={busyOther('confirm')} />
                  ) : null}
                  {canNoShow ? (
                    <Button
                      title="No show"
                      icon={UserX}
                      variant="danger-soft"
                      onClick={markNoShow}
                      loading={statusBusy === 'noShow'}
                      disabled={busyOther('noShow')}
                    />
                  ) : null}
                </div>
              </Card>
            </Section>
          ) : null}

          {canBill ? (
            <Section title="Billing">
              <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-ink-secondary">
                  Bill the consultation fee and the medicines prescribed at this visit. Prices come from the catalogue and can be changed.
                </p>
                <Button title="Collect payment" icon={IndianRupee} className="shrink-0" onClick={() => navigate(visitCollectUrl(appointment))} />
              </Card>
            </Section>
          ) : billingPending ? (
            <Section title="Billing">
              <Card>
                <Hint>Fees can be collected once the doctor completes the consultation.</Hint>
              </Card>
            </Section>
          ) : null}

          {canWriteNotes ? (
            <>
              {consultation || CONSULTABLE.includes(appointment.status) || AWAITING_CHECK_IN.includes(appointment.status) ? (
                <Section title="Consultation">
                  {consultation ? (
                    <Card>
                      <div className="mb-2 flex items-center gap-2">
                        <StatusBadge status={consultationBadge(consultation.status)} label={consultation.status} />
                        {consultation.version > 1 ? <span className="text-xs font-medium text-accent">v{consultation.version}</span> : null}
                      </div>
                      <InfoRow icon={FileText} label="Chief complaint" value={consultation.chiefComplaint || '—'} />
                      <InfoRow icon={Stethoscope} label="Diagnosis" value={consultation.diagnosis || '—'} last />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          title={consultation.status === CONSULTATION_STATUS.COMPLETED ? 'Open notes' : 'Continue notes'}
                          icon={NotebookPen}
                          variant="outline"
                          size="sm"
                          onClick={openNotes}
                          disabled={completing}
                        />
                        {consultation.status !== CONSULTATION_STATUS.COMPLETED ? (
                          <Button
                            title="Complete consultation"
                            icon={CheckCircle2}
                            size="sm"
                            onClick={completeConsultation}
                            loading={completing}
                            disabled={!hasClinicalNotes}
                          />
                        ) : null}
                      </div>
                      {consultation.status !== CONSULTATION_STATUS.COMPLETED && !hasClinicalNotes ? (
                        <Hint className="mt-2">Add a chief complaint or diagnosis in the notes before completing.</Hint>
                      ) : null}
                    </Card>
                  ) : CONSULTABLE.includes(appointment.status) ? (
                    <Card>
                      <Hint>No notes have been recorded for this visit yet.</Hint>
                      <Button className="mt-3" title="Start consultation" icon={Stethoscope} onClick={openNotes} />
                    </Card>
                  ) : (
                    <Card>
                      <Hint>The patient needs to be checked in at the front desk before the consultation.</Hint>
                    </Card>
                  )}
                </Section>
              ) : null}

              {consultation && canWriteRx ? (
                <Section title="Prescription">
                  <Card>
                    {rx ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="flex items-center gap-2 font-medium">
                          <Pill className="size-5 text-primary" />
                          {rx.itemCount != null ? `${rx.itemCount} medicine${rx.itemCount === 1 ? '' : 's'} prescribed` : 'Prescription written'}
                        </p>
                        <div className="flex gap-2">
                          <Button title="View" variant="outline" size="sm" onClick={openRx} />
                          <Button title="Edit" icon={Pencil} size="sm" onClick={editRx} />
                        </div>
                      </div>
                    ) : consultation.status === CONSULTATION_STATUS.DRAFT ? (
                      <Hint>Save the notes as in progress before writing a prescription.</Hint>
                    ) : (
                      <>
                        <Hint>No prescription yet.</Hint>
                        <Button className="mt-3" title="Add prescription" icon={Pill} onClick={editRx} />
                      </>
                    )}
                  </Card>
                </Section>
              ) : null}
            </>
          ) : null}

          {isPatient && consultation ? (
            <Section title="Doctor's notes">
              <Card>
                {consultation.chiefComplaint ? <InfoRow icon={FileText} label="Your complaint" value={consultation.chiefComplaint} /> : null}
                <InfoRow icon={Stethoscope} label="Diagnosis" value={consultation.diagnosis || '—'} />
                <InfoRow icon={NotebookPen} label="Treatment advice" value={consultation.recommendations || '—'} last />
                {rx ? <Button className="mt-3" title="View prescription" icon={Pill} variant="outline" size="sm" onClick={openRx} /> : null}
              </Card>
            </Section>
          ) : null}

          {isDoctorView && patient?.id ? (
            // The patient's chart: complaints, history, examination (incl. palpation), diagnosis.
            <div className="-mt-6">
              <PatientAssessmentSections patientId={patient.id} canEdit={isDoctorView} />
            </div>
          ) : null}

          {isDoctorView && patient ? (
            <>
              <Section title="Medical history">
                <Card>
                  {medicalHistory.length ? (
                    <ul className="flex flex-col gap-1.5">
                      {medicalHistory.map(h => (
                        <li key={h} className="flex items-start gap-2 text-sm">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Hint>No past medical history recorded.</Hint>
                  )}
                  <p className={cx('mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm', allergies.length ? 'font-semibold text-danger' : 'text-ink-muted')}>
                    <ShieldAlert className="size-4" />
                    Allergies: {allergies.length ? allergies.join(', ') : 'None known'}
                  </p>
                </Card>
              </Section>

              <Section title="Consultation history">
                {consultations.length ? (
                  <ConsultationTimeline items={consultations} doctorsById={doctorsById} onItemClick={c => navigate(paths.consultation(c.appointmentId))} />
                ) : (
                  <Card>
                    <EmptyState title="No consultations yet" className="py-6" />
                  </Card>
                )}
              </Section>

              <Section title="Overall prescriptions">
                {prescriptions.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {prescriptions.map(item => (
                      <PrescriptionCard
                        key={item.id}
                        prescription={item}
                        doctor={doctorsById[item.doctorId]}
                        onClick={() => navigate(paths.prescription(item.id))}
                      />
                    ))}
                  </div>
                ) : (
                  <Card>
                    <EmptyState title="No prescriptions yet" className="py-6" />
                  </Card>
                )}
              </Section>

              <Section title="Patient notes">
                {notes.length ? (
                  <div className="flex flex-col gap-3">
                    {notes.map(n => (
                      <Card key={n.id}>
                        <p className="text-xs font-semibold text-ink-muted">{n.date ? formatDate(n.date) : 'Note'}</p>
                        <p className="mt-1 text-sm whitespace-pre-line">{n.text}</p>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card>
                    <Hint>No clinical notes recorded for this patient yet.</Hint>
                  </Card>
                )}
              </Section>

              <Section title="Medical documents">
                <Card padded={false}>
                  {documents.length ? (
                    documents.map((d, i) => (
                      <div key={d.id || `${d.name}-${i}`} className={cx('flex items-center gap-3 px-4 py-3', i < documents.length - 1 && 'border-b border-border')}>
                        <span className="rounded-lg bg-info-light p-2 text-accent">
                          <FileText className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{d.name}</p>
                          <Hint className="text-xs">Uploaded {d.uploadedOn ? formatDate(d.uploadedOn) : '—'}</Hint>
                        </div>
                      </div>
                    ))
                  ) : (
                    <Hint className="px-4 py-4">No documents uploaded.</Hint>
                  )}
                </Card>
              </Section>
            </>
          ) : null}
        </div>

        <aside className="flex flex-col gap-6">
          {!isPatient && patient ? (
            <Section title="Patient">
              <PatientCard patient={patient} onClick={() => navigate(paths.patient(patient.id))} />
            </Section>
          ) : null}
          {doctor ? (
            <Section title="Doctor">
              <DoctorCard doctor={doctor} onClick={DOCTOR_PAGE_ROLES.includes(user.role) ? () => navigate(paths.doctor(doctor.id)) : undefined} />
            </Section>
          ) : null}
        </aside>
      </div>
    </>
  );
}
