import { Trash2 } from 'lucide-react';
import { Button, DateInput, Modal, Select, TextField, cx } from '../../../components/ui';
import { ASSESSMENT_FORMS, GOAL_OPTIONS, dayCount, goalLabel, readPath, writePath } from '../../../utils/patientAssessment';
import { DELETE_LABELS } from './helpers';

/** Title of the open form (same wording as the mobile app). */
function modalTitle(kind, editing) {
  if (kind === 'payment') return 'Add payment';
  if (kind === 'document') return 'Medical document';
  if (kind === 'treatment') return 'Edit treatment';
  if (kind === 'followUp') return editing ? 'Edit follow up' : 'Add follow up';
  if (kind === 'reevaluation') return editing ? 'Edit re-evaluation' : 'Add re-evaluation';
  if (kind === 'medicalInfo') return 'Allergies & medical history';
  if (kind === 'note') return editing ? 'Edit note' : 'Add note';
  // Section forms open pre-filled, so they edit.
  return (ASSESSMENT_FORMS[kind]?.title || 'Add details').replace(/^Add /, 'Edit ');
}

/**
 * Every form of the patient detail page in one dialog, picked by `kind`:
 * an assessment section, treatment, re-evaluation, follow-up, note,
 * document name, allergies & history, or a treatment payment.
 */
export default function ChartEditModal({
  kind,
  editingId,
  saving,
  onClose,
  onSave,
  onDelete,
  formDraft,
  setFormDraft,
  rowDraft,
  setRowDraft,
  draft,
  setDraft,
  medicalDraft,
  setMedicalDraft,
  paymentDraft,
  setPaymentDraft,
  editingDocument,
  onViewDocument,
  onToggleDay,
  onChangeGoalType,
}) {
  const setRow = key => e => setRowDraft(current => ({ ...current, [key]: e.target.value }));
  const goalType = formDraft.treatment?.goalType;
  const canDelete = !!editingId && !!DELETE_LABELS[kind];

  let body;
  if (kind === 'payment') {
    body = (
      <>
        <TextField
          label="Treatment"
          multiline
          value={paymentDraft.treatment}
          onChange={e => setPaymentDraft(current => ({ ...current, treatment: e.target.value }))}
          placeholder="Treatment related to this payment"
        />
        <TextField
          label="Amount"
          inputMode="decimal"
          value={paymentDraft.amount}
          onChange={e => setPaymentDraft(current => ({ ...current, amount: e.target.value }))}
          placeholder="Amount in rupees"
        />
      </>
    );
  } else if (kind === 'treatment') {
    body = (
      <>
        <Select
          label="Goal"
          value={goalType || ''}
          options={GOAL_OPTIONS}
          onValueChange={onChangeGoalType}
          placeholder="Select long term or short term goal"
        />
        {goalType ? (
          <>
            <TextField
              label={goalLabel(goalType)}
              multiline
              value={goalType === 'long' ? formDraft.treatment.longTerm : formDraft.treatment.shortTerm}
              onChange={e =>
                setFormDraft(current => writePath(current, goalType === 'long' ? 'treatment.longTerm' : 'treatment.shortTerm', e.target.value))
              }
            />
            <TextField
              label="Treatment plan"
              multiline
              value={formDraft.treatment.plan}
              onChange={e => setFormDraft(current => writePath(current, 'treatment.plan', e.target.value))}
            />
            <p className="text-sm text-ink-secondary">
              Select days for this {goalType === 'long' ? 'long term' : 'short term'} goal
              {goalType === 'long' ? ' (Day 1 to Day 30)' : ' (Day 1 to Day 10)'}
            </p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: dayCount(goalType) }, (_, i) => {
                const day = String(i + 1);
                const active = (formDraft.treatment.selectedDays || []).map(String).includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleDay(day)}
                    className={cx(
                      'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
                      active ? 'border-primary bg-primary text-white' : 'border-border bg-surface text-ink-secondary hover:border-primary/50',
                    )}>
                    Day {day}
                  </button>
                );
              })}
            </div>
            {(formDraft.treatment.selectedDays || []).map(day => (
              <TextField
                key={`note-${day}`}
                label={`Day ${day} treatment`}
                multiline
                rows={2}
                value={formDraft.treatment.dayNotes?.[day] || ''}
                onChange={e => setFormDraft(current => writePath(current, `treatment.dayNotes.${day}`, e.target.value))}
              />
            ))}
          </>
        ) : null}
      </>
    );
  } else if (kind === 'followUp') {
    body = (
      <>
        <DateInput label="Date" value={rowDraft.date} onChange={setRow('date')} />
        <TextField label="Findings" multiline value={rowDraft.findings} onChange={setRow('findings')} />
        <DateInput label="Next follow-up" value={rowDraft.nextDate} onChange={setRow('nextDate')} />
        <TextField label="Remarks" multiline value={rowDraft.remarks} onChange={setRow('remarks')} />
      </>
    );
  } else if (kind === 'reevaluation') {
    body = (
      <>
        <DateInput label="Date" value={rowDraft.date} onChange={setRow('date')} />
        <TextField label="Pain" inputMode="numeric" value={rowDraft.pain} onChange={setRow('pain')} placeholder="0 to 10" />
        <TextField label="Findings" multiline value={rowDraft.findings} onChange={setRow('findings')} />
        <TextField label="Plan" multiline value={rowDraft.plan} onChange={setRow('plan')} />
      </>
    );
  } else if (kind === 'medicalInfo') {
    body = (
      <>
        <TextField
          label="Allergies"
          multiline
          value={medicalDraft.allergies}
          onChange={e => setMedicalDraft(current => ({ ...current, allergies: e.target.value }))}
          placeholder="One per line, e.g. Penicillin"
          hint="One per line. Leave empty for none known."
        />
        <TextField
          label="Past conditions"
          multiline
          value={medicalDraft.history}
          onChange={e => setMedicalDraft(current => ({ ...current, history: e.target.value }))}
          placeholder="One per line, e.g. Type 2 diabetes"
        />
      </>
    );
  } else if (ASSESSMENT_FORMS[kind]) {
    body = ASSESSMENT_FORMS[kind].fields.map(field => (
      <TextField
        key={field.path}
        label={field.label}
        multiline={field.multiline}
        value={String(readPath(formDraft, field.path) ?? '')}
        onChange={e => setFormDraft(current => writePath(current, field.path, e.target.value))}
        placeholder={field.placeholder}
      />
    ));
  } else if (kind === 'document') {
    body = (
      <>
        <TextField label="Name" value={draft} onChange={e => setDraft(e.target.value)} placeholder="e.g. MRI report" autoFocus />
        {editingDocument ? (
          <Button
            className="self-start"
            title={editingDocument.isImage ? 'View photo' : 'Open document'}
            variant="soft"
            size="sm"
            onClick={onViewDocument}
          />
        ) : null}
      </>
    );
  } else {
    body = <TextField label="Note" multiline rows={5} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Enter details" autoFocus />;
  }

  return (
    <Modal
      open={!!kind}
      onClose={onClose}
      size={kind === 'treatment' ? 'lg' : 'md'}
      title={kind ? modalTitle(kind, !!editingId) : undefined}
      footer={
        <>
          {canDelete ? (
            <Button className="mr-auto" variant="danger-soft" icon={Trash2} title="Delete" onClick={onDelete} disabled={saving} />
          ) : null}
          <Button variant="outline" title="Cancel" onClick={onClose} disabled={saving} />
          <Button type="submit" form="patient-chart-form" title="Save" loading={saving} />
        </>
      }>
      <form
        id="patient-chart-form"
        className="flex flex-col gap-3"
        onSubmit={e => {
          e.preventDefault();
          onSave();
        }}>
        {body}
      </form>
    </Modal>
  );
}
