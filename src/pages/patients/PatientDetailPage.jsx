import { useCallback, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Pencil, Phone } from 'lucide-react';
import { Button, ErrorState, PageHeader, Spinner, Tabs } from '../../components/ui';
import PhotoInput from '../../components/PhotoInput';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import useDetail from '../../hooks/useDetail';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import appointmentService from '../../services/appointmentService';
import consultationService from '../../services/consultationService';
import prescriptionService from '../../services/prescriptionService';
import doctorService from '../../services/doctorService';
import treatmentService from '../../services/treatmentService';
import patientChartService, { parseList } from '../../services/patientChartService';
import { createCharge, listChargesByPatient } from '../../services/patientChargeService';
import { rupees } from '../../utils/format';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { ASSESSMENT_FORMS, EMPTY_ASSESSMENT, dayCount, mergeAssessment, writePath } from '../../utils/patientAssessment';
import { todayISO } from '../../utils/date';
import paths from '../../routes/paths';
import PatientHero from './detail/PatientHero';
import OverviewTab from './detail/OverviewTab';
import AssessmentTab from './detail/AssessmentTab';
import TreatmentTab from './detail/TreatmentTab';
import VisitsTab from './detail/VisitsTab';
import NotesDocumentsTab from './detail/NotesDocumentsTab';
import ChartEditModal from './detail/ChartEditModal';
import DocumentViewer, { openDocumentInTab } from './detail/DocumentViewer';
import {
  DELETE_LABELS,
  DOCUMENT_ACCEPT,
  EMPTY_CHART,
  EMPTY_FOLLOW_UP,
  EMPTY_PAYMENT,
  EMPTY_REEVAL,
  INACTIVE,
  asTreatments,
  byDateThenId,
  byDateTime,
  latestAppointment,
  patientIssues,
  sessionHistoryRows,
  uniqueText,
  upsert,
} from './detail/helpers';

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

/** Collect-payment link for a treatment charge (receptionist). */
const collectUrl = (patientId, chargeId) =>
  `${paths.paymentCollect}?${new URLSearchParams({ patientId, visitType: 'treatment', chargeId })}`;

export default function PatientDetailPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const canSeeClinical = can(PERMISSIONS.CONSULTATION_VIEW);
  const canSeeRx = can(PERMISSIONS.PRESCRIPTION_VIEW);
  const canAdd = user.role === ROLES.DOCTOR;
  const canSeePayments = [ROLES.DOCTOR, ROLES.RECEPTIONIST, ROLES.ADMIN].includes(user.role);
  const canCollect = user.role === ROLES.RECEPTIONIST;
  // The web consultation page is open to admins and doctors only.
  const canOpenConsultation = [ROLES.ADMIN, ROLES.DOCTOR].includes(user.role);
  // Receptionists have no access to clinical data (the API answers 403).
  const canLoadChart = canSeeClinical && user.role !== ROLES.RECEPTIONIST;
  // Latest vitals (GET /patients/:id/vitals/latest) on the Overview tab.
  const canSeeVitals = [ROLES.ADMIN, ROLES.DOCTOR, ROLES.NURSE].includes(user.role);
  // Nurses see the doctor's treatment plans and record each day's session.
  const isNurse = user.role === ROLES.NURSE;
  const canLoadPlans = canSeeClinical || isNurse;

  const [chart, setChart] = useState(EMPTY_CHART);
  const [chartSource, setChartSource] = useState(null);
  const [saving, setSaving] = useState(false);
  const [medicalDraft, setMedicalDraft] = useState({ allergies: '', history: '' });
  const [viewDoc, setViewDoc] = useState(null);
  const [addKind, setAddKind] = useState(null);
  // Set when the open form edits an existing re-evaluation, follow-up, note or document.
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [formDraft, setFormDraft] = useState(EMPTY_ASSESSMENT);
  const [rowDraft, setRowDraft] = useState(EMPTY_FOLLOW_UP);
  const [paymentDraft, setPaymentDraft] = useState(EMPTY_PAYMENT);
  const documentPicker = useRef(null);

  const { data, loading, error, reload, id: patientId } = useDetail(async id => {
    if (user.role === ROLES.PATIENT && String(id) !== String(user.patientId)) {
      throw new Error('You do not have access to this record.');
    }
    const [patient, appointments, consultations, prescriptions, doctors, treatments, charges, chartResult, latestVitals] = await Promise.all([
      patientService.get(id),
      appointmentService.listByPatient(id).catch(() => []),
      canSeeClinical ? consultationService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      canSeeRx ? prescriptionService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      doctorService.list().catch(() => []),
      canLoadPlans ? treatmentService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      canSeePayments ? listChargesByPatient(id).catch(() => []) : Promise.resolve([]),
      // A chart failure must not hide the rest of the patient record.
      canLoadChart
        ? patientChartService
            .getChart(id)
            .then(loaded => ({ chart: loaded, chartError: '' }))
            .catch(e => ({ chart: null, chartError: e.message || 'Could not load the patient chart' }))
        : Promise.resolve({ chart: null, chartError: '' }),
      canSeeVitals ? appointmentService.latestVitals(id).catch(() => null) : Promise.resolve(null),
    ]);
    return {
      patient,
      appointments: appointments || [],
      consultations: consultations || [],
      prescriptions: prescriptions || [],
      treatments: asTreatments(treatments),
      plans: Array.isArray(treatments) ? treatments : [],
      charges: charges || [],
      doctorsById: Object.fromEntries((doctors || []).map(d => [d.id, d])),
      chart: chartResult.chart,
      chartError: chartResult.chartError,
      latestVitals,
    };
  });

  // Every (re)load replaces the chart with what the server has.
  if (data !== chartSource) {
    setChartSource(data);
    setChart(data?.chart || EMPTY_CHART);
  }

  const closeModal = useCallback(() => {
    setAddKind(null);
    setEditingId(null);
  }, []);
  const closeViewer = useCallback(() => setViewDoc(null), []);

  const tab = searchParams.get('tab') || 'overview';
  const setTab = value => setSearchParams(value === 'overview' ? {} : { tab: value }, { replace: true });

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Patient" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Patient" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const { patient, appointments, consultations, prescriptions, treatments, plans, charges, doctorsById, chartError } = data;
  const assessment = chart.assessment;

  // Without the loaded chart (and its version) edits could overwrite data, so editing waits for it.
  const canEditChart = canAdd && !chartError;
  const canEditPatient = can(PERMISSIONS.PATIENT_EDIT);

  // ---- Derived view data (same rules as the mobile screen) ----
  const today = todayISO();
  const nextAppointment = [...appointments].filter(a => a.date >= today && !INACTIVE.includes(a.status)).sort(byDateTime)[0];
  const notes = [
    ...consultations
      .map(c => ({ id: c.id, date: c.date, text: [c.doctorNotes, c.observations, c.recommendations].filter(Boolean).join(' · ') }))
      .filter(n => n.text),
    ...chart.notes,
  ];
  const recordedHistory = patient.medicalHistory || [];
  const historyFromConsults = [...new Set(consultations.map(c => c.diagnosis).filter(Boolean))];
  const medicalHistory = uniqueText(recordedHistory.length ? recordedHistory : historyFromConsults);
  const latestAdvice = consultations.find(c => c.recommendations || c.diagnosis || c.doctorNotes);
  const suggestedTreatment =
    treatments[0] ||
    (latestAdvice
      ? { title: latestAdvice.diagnosis || 'Suggested treatment', details: latestAdvice.recommendations || latestAdvice.doctorNotes || '' }
      : null);
  const issues = patientIssues(patient, appointments, consultations);
  const latestConsult = consultations[0];
  const diagnosisText = assessment.diagnosis || latestConsult?.diagnosis || '';

  const vm = {
    patient,
    assessment,
    chart,
    chartError,
    consultations,
    prescriptions,
    charges,
    doctorsById,
    notes,
    recordedHistory,
    medicalHistory,
    suggestedTreatment,
    plans,
    latestConsult,
    latestVitals: data.latestVitals || latestConsult?.vitals || {},
    vitalsRecord: data.latestVitals,
    complaintsText: assessment.complaints || issues.join(', '),
    diagnosisText,
    allergies: patient.allergies || [],
    emergency: patient.emergencyContact || {},
    assigned: doctorsById[patient.assignedDoctorId],
    sessionRows: sessionHistoryRows(consultations, appointments),
    paymentRows: charges.map(charge => ({
      id: charge.id,
      treatment: charge.treatment,
      amount: rupees(charge.amount),
      status: charge.status || 'Pending',
    })),
  };

  // ---- Actions ----
  const editPatient = () => navigate(paths.patientEdit(patient.id));
  const openConsultation = appointmentId => appointmentId && navigate(paths.consultation(appointmentId));

  /** Notes and documents: Admin, or the doctor who wrote / uploaded them (the server checks too). */
  const ownsRow = row => user.role === ROLES.ADMIN || (row?.authorUserId != null && String(row.authorUserId) === String(user.id));

  /** A 409 means another user saved the assessment since we loaded it: reload instead of overwriting. */
  const saveFailed = (e, fallback) => {
    if (e.status === 409) {
      toast.error('Someone else changed this chart. Loading the latest version.');
      closeModal();
      reload();
      return;
    }
    toast.error(e.message || fallback);
  };

  const openAdd = kind => {
    if (kind === 'medicalInfo') {
      setMedicalDraft({ allergies: (patient.allergies || []).join('\n'), history: (patient.medicalHistory || []).join('\n') });
    }
    setEditingId(null);
    setDraft('');
    setFormDraft(mergeAssessment(assessment));
    setRowDraft(kind === 'reevaluation' ? { ...EMPTY_REEVAL, date: todayISO() } : { ...EMPTY_FOLLOW_UP, date: todayISO() });
    setAddKind(kind);
  };

  /** Re-evaluation / follow-up row clicked: the same form, filled in, saved with PUT. */
  const openEditRow = (kind, row) => {
    const list = kind === 'reevaluation' ? chart.reevaluations : chart.followUps;
    const item = list.find(r => r.id === row.id);
    if (!item) return;
    setRowDraft(
      kind === 'reevaluation'
        ? { date: item.date, pain: item.pain, findings: item.findings, plan: item.plan }
        : { date: item.date, findings: item.findings, nextDate: item.nextDate, remarks: item.remarks },
    );
    setEditingId(item.id);
    setAddKind(kind);
  };

  /** The Notes table mixes chart notes ("note-…") with notes taken from consultations. */
  const openNote = row => {
    const note = chart.notes.find(n => n.id === row.id);
    if (!note) {
      const consultation = consultations.find(c => c.id === row.id);
      if (consultation?.appointmentId && canOpenConsultation) openConsultation(consultation.appointmentId);
      return;
    }
    if (!ownsRow(note)) {
      toast.error('Only the doctor who wrote this note can change it.');
      return;
    }
    setDraft(note.text);
    setEditingId(note.id);
    setAddKind('note');
  };

  const toggleDay = day => {
    setFormDraft(current => {
      const selected = new Set((current.treatment?.selectedDays || []).map(String));
      if (selected.has(day)) selected.delete(day);
      else selected.add(day);
      return writePath(current, 'treatment.selectedDays', [...selected].sort((a, b) => Number(a) - Number(b)));
    });
  };

  const changeGoalType = value => {
    setFormDraft(current => {
      const max = dayCount(value);
      const selectedDays = (current.treatment?.selectedDays || []).map(String).filter(day => Number(day) <= max);
      const next = writePath(current, 'treatment.goalType', value);
      next.treatment.selectedDays = selectedDays;
      return next;
    });
  };

  const addConsultation = () => {
    const appointment = latestAppointment(appointments);
    if (!appointment) {
      toast.error('Book an appointment before adding a consultation.');
      return;
    }
    openConsultation(appointment.id);
  };

  const addPrescription = () => {
    const consultation = consultations[0];
    if (!consultation) {
      toast.error('Add a consultation before writing a prescription.');
      return;
    }
    navigate(paths.prescriptionEdit(consultation.id));
  };

  /** Uploads the picked file (POST /patients/:id/documents). */
  const uploadDocument = async file => {
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error('The document must be 5 MB or smaller.');
      return;
    }
    setSaving(true);
    try {
      const name = file.name.replace(/\.[^.]+$/, '').trim() || 'Medical document';
      const document = await patientChartService.uploadDocument(patientId, file, name);
      setChart(current => ({ ...current, documents: [document, ...current.documents] }));
      toast.success('Document uploaded');
    } catch (e) {
      toast.error(e.message || 'Could not upload the document');
    } finally {
      setSaving(false);
    }
  };

  const openPayment = () => {
    setPaymentDraft({ treatment: assessment.treatment?.plan || diagnosisText || '', amount: '' });
    setEditingId(null);
    setAddKind('payment');
  };

  const collectCharge = charge => navigate(collectUrl(patient.id, charge.id));

  /** Doctor sends a treatment charge to reception (Payment section). */
  const savePayment = async () => {
    setSaving(true);
    try {
      await createCharge({
        patientId: patient.id,
        patientName: patient.name,
        patientCode: patient.patientCode,
        patientPhone: patient.phone || '',
        doctorId: user.doctorId || null,
        doctorName: user.name || '',
        treatment: paymentDraft.treatment,
        amount: paymentDraft.amount,
      });
      closeModal();
      setPaymentDraft(EMPTY_PAYMENT);
      toast.success('Payment sent to reception');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not add the payment');
    } finally {
      setSaving(false);
    }
  };

  /** Photos open full screen; other documents (PDF) open in a new tab. */
  const viewDocument = async document => {
    if (document.isImage) {
      setViewDoc(document);
      return;
    }
    try {
      await openDocumentInTab(document);
    } catch (e) {
      toast.error(e.message || 'Could not open the document');
    }
  };

  /** The uploader (or an Admin) gets rename / delete / view; everyone else views. */
  const openDocument = row => {
    const document = chart.documents.find(d => d.id === row.id);
    if (!document) return;
    if (canEditChart && ownsRow(document)) {
      setDraft(document.name);
      setEditingId(document.id);
      setAddKind('document');
      return;
    }
    viewDocument(document);
  };

  const editingDocument = addKind === 'document' ? chart.documents.find(d => d.id === editingId) : null;

  const viewEditingDocument = () => {
    const document = editingDocument;
    closeModal();
    if (document) viewDocument(document);
  };

  /** Client-side checks before calling the API. Returns an error message or ''. */
  const draftError = () => {
    if (addKind === 'treatment') {
      if (!formDraft.treatment?.goalType) return 'Select short term goal or long term goal';
      if (!(formDraft.treatment.selectedDays || []).length) return 'Select the treatment days';
    }
    if (addKind === 'followUp' && (!rowDraft.date || !String(rowDraft.findings || '').trim())) return 'Enter the follow-up date and findings';
    if (addKind === 'reevaluation' && (!rowDraft.date || !String(rowDraft.findings || '').trim())) return 'Enter the re-evaluation date and findings';
    if (addKind === 'note' && !draft.trim()) return 'Enter the note';
    if (addKind === 'document' && !draft.trim()) return 'Enter the document name';
    return '';
  };

  const saveDraft = async () => {
    if (saving) return;
    if (addKind === 'payment') {
      await savePayment();
      return;
    }
    const problem = draftError();
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      if (addKind === 'treatment' || ASSESSMENT_FORMS[addKind]) {
        // One form = whole sections; the server replaces them and bumps the version.
        const result = await patientChartService.saveSection(patientId, addKind, mergeAssessment(formDraft), chart.version);
        setChart(current => ({ ...current, assessment: result.assessment, version: result.version }));
      } else if (addKind === 'followUp') {
        const row = editingId
          ? await patientChartService.updateFollowUp(patientId, editingId, rowDraft)
          : await patientChartService.addFollowUp(patientId, rowDraft);
        setChart(current => ({ ...current, followUps: upsert(current.followUps, row).sort(byDateThenId) }));
      } else if (addKind === 'reevaluation') {
        const row = editingId
          ? await patientChartService.updateReevaluation(patientId, editingId, rowDraft)
          : await patientChartService.addReevaluation(patientId, rowDraft);
        setChart(current => ({ ...current, reevaluations: upsert(current.reevaluations, row).sort(byDateThenId) }));
      } else if (addKind === 'note' && editingId) {
        const note = await patientChartService.updateNote(patientId, chart.notes.find(n => n.id === editingId), draft);
        setChart(current => ({ ...current, notes: current.notes.map(n => (n.id === note.id ? note : n)) }));
      } else if (addKind === 'note') {
        const note = await patientChartService.addNote(patientId, draft);
        setChart(current => ({ ...current, notes: [note, ...current.notes] }));
      } else if (addKind === 'document') {
        const document = await patientChartService.renameDocument(patientId, editingId, draft);
        setChart(current => ({ ...current, documents: current.documents.map(d => (d.id === document.id ? document : d)) }));
      } else if (addKind === 'medicalInfo') {
        await patientChartService.updateMedicalInfo(patientId, {
          allergies: parseList(medicalDraft.allergies),
          medicalHistory: parseList(medicalDraft.history),
        });
        reload();
      }
      closeModal();
      setDraft('');
      toast.success('Saved');
    } catch (e) {
      saveFailed(e, 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  /** Delete button of the edit form (re-evaluation, follow-up, note or document). */
  const deleteEditing = async () => {
    const kind = addKind;
    const rowId = editingId;
    if (saving || !rowId || !DELETE_LABELS[kind]) return;
    const ok = await confirm({
      title: `Delete this ${DELETE_LABELS[kind]}?`,
      message: 'This cannot be undone.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    setSaving(true);
    try {
      if (kind === 'reevaluation') {
        await patientChartService.deleteReevaluation(patientId, rowId);
        setChart(current => ({ ...current, reevaluations: current.reevaluations.filter(r => r.id !== rowId) }));
      } else if (kind === 'followUp') {
        await patientChartService.deleteFollowUp(patientId, rowId);
        setChart(current => ({ ...current, followUps: current.followUps.filter(r => r.id !== rowId) }));
      } else if (kind === 'note') {
        await patientChartService.deleteNote(patientId, chart.notes.find(n => n.id === rowId));
        setChart(current => ({ ...current, notes: current.notes.filter(n => n.id !== rowId) }));
      } else if (kind === 'document') {
        await patientChartService.deleteDocument(patientId, rowId);
        setChart(current => ({ ...current, documents: current.documents.filter(d => d.id !== rowId) }));
      }
      closeModal();
      setDraft('');
      toast.success('Deleted');
    } catch (e) {
      saveFailed(e, 'Could not delete. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const act = {
    canAdd,
    canEditChart,
    canEditPatient,
    canSeeClinical,
    canSeeRx,
    canSeePayments,
    canCollect,
    canSeeVitals,
    canOpenConsultation,
    canManagePlans: [ROLES.ADMIN, ROLES.DOCTOR].includes(user.role),
    canRecordSessions: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.NURSE].includes(user.role),
    isAdmin: user.role === ROLES.ADMIN,
    saving,
    reload,
    editPatient,
    openAdd,
    openEditRow,
    openNote,
    openDocument,
    openPayment,
    collectCharge,
    addConsultation,
    addPrescription,
    addDocument: () => documentPicker.current?.click(),
    openConsultation,
    openPrescription: rxId => navigate(paths.prescription(rxId)),
  };

  const tabs = [
    { value: 'overview', label: 'Overview' },
    canSeeClinical && { value: 'assessment', label: 'Assessment' },
    canLoadPlans && { value: 'treatment', label: 'Treatment' },
    (canSeeClinical || canSeeRx || canAdd || vm.sessionRows.length) && { value: 'visits', label: 'Visits & prescriptions' },
    canSeeClinical && { value: 'notes', label: 'Notes & documents' },
  ].filter(Boolean);
  const activeTab = tabs.some(t => t.value === tab) ? tab : 'overview';

  return (
    <>
      <PageHeader
        title={patient.name}
        subtitle={patient.patientCode}
        back
        actions={
          <>
            {patient.phone ? (
              <Button variant="outline" icon={Phone} title="Call" onClick={() => window.location.assign(`tel:${patient.phone.replace(/\s/g, '')}`)} />
            ) : null}
            {canEditPatient ? <Button variant="outline" icon={Pencil} title="Edit patient" onClick={editPatient} /> : null}
            {can(PERMISSIONS.APPOINTMENT_CREATE) ? (
              <Button icon={CalendarPlus} title="Book appointment" to={paths.appointmentNew({ patientId: patient.id })} />
            ) : null}
          </>
        }
      />

      <PatientHero patient={patient} nextAppointment={nextAppointment} />

      <Tabs tabs={tabs} value={activeTab} onChange={setTab} />

      {activeTab === 'overview' ? <OverviewTab vm={vm} act={act} /> : null}
      {activeTab === 'assessment' ? <AssessmentTab vm={vm} act={act} /> : null}
      {activeTab === 'treatment' ? <TreatmentTab vm={vm} act={act} /> : null}
      {activeTab === 'visits' ? <VisitsTab vm={vm} act={act} /> : null}
      {activeTab === 'notes' ? <NotesDocumentsTab vm={vm} act={act} /> : null}

      <ChartEditModal
        kind={addKind}
        editingId={editingId}
        saving={saving}
        onClose={closeModal}
        onSave={saveDraft}
        onDelete={deleteEditing}
        formDraft={formDraft}
        setFormDraft={setFormDraft}
        rowDraft={rowDraft}
        setRowDraft={setRowDraft}
        draft={draft}
        setDraft={setDraft}
        medicalDraft={medicalDraft}
        setMedicalDraft={setMedicalDraft}
        paymentDraft={paymentDraft}
        setPaymentDraft={setPaymentDraft}
        editingDocument={editingDocument}
        onViewDocument={viewEditingDocument}
        onToggleDay={toggleDay}
        onChangeGoalType={changeGoalType}
      />

      <PhotoInput ref={documentPicker} accept={DOCUMENT_ACCEPT} onPick={uploadDocument} />
      <DocumentViewer document={viewDoc} onClose={closeViewer} onError={toast.error} />
    </>
  );
}
