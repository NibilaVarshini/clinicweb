import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Pill, Plus, Save, X } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, PageHeader, Spinner, TextField } from '../../components/ui';
import MedicinePicker from '../../components/MedicinePicker';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import consultationService, { CONSULTATION_STATUS } from '../../services/consultationService';
import prescriptionService, { MAX_ITEMS } from '../../services/prescriptionService';
import { PERMISSIONS } from '../../constants/permissions';
import { prescriptionItemSchema } from '../../utils/validation';

let lineKey = 0;
const newLine = medicine => ({
  key: `line-${(lineKey += 1)}`,
  medicineId: medicine.id || null,
  name: medicine.name,
  type: medicine.type || '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
});

/** Field errors for one line: { dosage: 'Dosage is required', … } or {}. */
function lineErrors(line) {
  try {
    prescriptionItemSchema.validateSync(line, { abortEarly: false });
    return {};
  } catch (e) {
    return Object.fromEntries((e.inner || []).map(err => [err.path, err.message]));
  }
}

/** Doctor writes or edits the prescription of a consultation. */
export default function PrescriptionEditorPage() {
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.PRESCRIPTION_EDIT);
  const [lines, setLines] = useState(null);
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const { data, loading, error, reload } = useAsync(async () => {
    if (!allowed) return null;
    const consultation = await consultationService.get(consultationId);
    const prescription = consultation.prescription?.id ? await prescriptionService.get(consultation.prescription.id) : null;
    return { consultation, prescription };
  }, [consultationId]);

  useEffect(() => {
    if (!data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the editable copy starts from the loaded prescription
    setLines((data.prescription?.items || []).map(i => ({ ...newLine({ id: i.medicineId, name: i.name, type: i.type }), ...i })));
    setNotes(data.prescription?.notes || '');
  }, [data]);

  if (!allowed) {
    return (
      <>
        <PageHeader title="Prescription" back />
        <ErrorState message="Only doctors can write prescriptions." />
      </>
    );
  }
  if (!data || !lines) {
    return (
      <>
        <PageHeader title="Prescription" back />
        {loading || !error ? <Spinner /> : <ErrorState message={error} onRetry={reload} />}
      </>
    );
  }

  const { consultation, prescription } = data;
  const needsReason = !!prescription && consultation.status === CONSULTATION_STATUS.COMPLETED;
  const errorsByLine = lines.map(lineErrors);

  const update = (key, change) => {
    setFormError('');
    setLines(prev => prev.map(l => (l.key === key ? { ...l, ...change } : l)));
  };
  const remove = key => setLines(prev => prev.filter(l => l.key !== key));
  const add = medicine => {
    setFormError('');
    setLines(prev => [...prev, newLine(medicine)]);
  };

  const onSave = async () => {
    setShowErrors(true);
    setFormError('');
    if (!lines.length) {
      setFormError('Add at least one medicine.');
      return;
    }
    if (errorsByLine.some(e => Object.keys(e).length)) {
      setFormError('Fill in dosage, frequency and duration for every medicine.');
      return;
    }
    if (needsReason && reason.trim().length < 3) {
      setFormError('This consultation is completed. Enter a reason for the change.');
      return;
    }
    setSaving(true);
    try {
      if (prescription) {
        await prescriptionService.update(prescription.id, lines, notes, needsReason ? reason : undefined);
      } else {
        await prescriptionService.create(consultation.id, lines, notes);
      }
      toast.success(prescription ? 'Prescription updated' : 'Prescription saved');
      navigate(-1);
    } catch (e) {
      setFormError(e.message || 'Could not save the prescription');
      setSaving(false);
    }
  };

  const patientName = consultation.patient?.name;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={prescription ? 'Edit prescription' : 'New prescription'}
        subtitle={patientName || consultation.diagnosis || undefined}
        back
        actions={<Button title="Save prescription" icon={Save} onClick={onSave} loading={saving} />}
      />

      {consultation.diagnosis ? (
        <p className="mb-4 rounded-lg bg-primary-light px-3 py-2 text-sm text-primary-dark">Diagnosis: {consultation.diagnosis}</p>
      ) : null}

      <div className="flex flex-col gap-3">
        {lines.length ? (
          lines.map((line, index) => {
            const errs = showErrors ? errorsByLine[index] : {};
            return (
              <Card key={line.key}>
                <div className="mb-3 flex items-start gap-2">
                  <span className="font-semibold text-ink-muted">{index + 1}.</span>
                  <div className="flex-1">
                    <p className="font-semibold">{line.name}</p>
                    <p className="text-xs text-ink-muted">{line.medicineId ? ['Catalogue', line.type].filter(Boolean).join(' · ') : 'Custom'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(line.key)}
                    aria-label={`Remove ${line.name}`}
                    className="rounded-lg p-1 text-ink-muted hover:bg-danger-light hover:text-danger">
                    <X className="size-5" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <TextField label="Dosage" placeholder="1 tablet" value={line.dosage} onChange={e => update(line.key, { dosage: e.target.value })} error={errs.dosage} />
                  <TextField label="Frequency" placeholder="1-0-1" value={line.frequency} onChange={e => update(line.key, { frequency: e.target.value })} error={errs.frequency} />
                  <TextField label="Duration" placeholder="5 days" value={line.duration} onChange={e => update(line.key, { duration: e.target.value })} error={errs.duration} />
                </div>
                <TextField
                  className="mt-3"
                  label="Instructions"
                  placeholder="e.g. After food"
                  value={line.instructions}
                  onChange={e => update(line.key, { instructions: e.target.value })}
                  error={errs.instructions}
                />
              </Card>
            );
          })
        ) : (
          <Card>
            <EmptyState icon={Pill} title="No medicines yet" message="Add medicines from the catalogue or by name." />
          </Card>
        )}

        {lines.length < MAX_ITEMS ? (
          <Button className="self-start" title="Add medicine" icon={Plus} variant="soft" onClick={() => setPickerOpen(true)} />
        ) : (
          <p className="text-sm text-ink-muted">A prescription can have up to {MAX_ITEMS} medicines.</p>
        )}

        <TextField
          label="General instructions"
          placeholder="e.g. Continue exercises twice daily. Review after 2 weeks."
          value={notes}
          onChange={e => setNotes(e.target.value)}
          multiline
        />

        {needsReason ? (
          <TextField
            label="Reason for change"
            placeholder="Why are you changing this prescription?"
            hint="Required: the previous version is kept in the history."
            value={reason}
            onChange={e => setReason(e.target.value)}
          />
        ) : null}

        {formError ? (
          <p role="alert" className="rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button title="Save prescription" icon={Save} onClick={onSave} loading={saving} />
        </div>
      </div>

      <MedicinePicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={add} />
    </div>
  );
}
