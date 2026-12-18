import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button, Card, Modal, SectionHeader, Spinner, TextField } from './ui';
import RecordTable from './RecordTable';
import useAsync from '../hooks/useAsync';
import useToast from '../hooks/useToast';
import patientChartService from '../services/patientChartService';
import { ASSESSMENT_FORMS, RECORD_FIELDS, mergeAssessment, readPath, recordRows, writePath } from '../utils/patientAssessment';

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field' },
  { key: 'record', label: 'Record' },
];

const orDash = value => (value && String(value).trim()) || '—';

/**
 * The patient's Complaints, History, Examination (observation, palpation, testing)
 * and Diagnosis from GET /patients/:id/chart, each editable with its
 * ASSESSMENT_FORMS form (PUT /patients/:id/assessment) when `canEdit`.
 */
export default function PatientAssessmentSections({ patientId, canEdit = false }) {
  const toast = useToast();
  const { data: chart, loading, error, reload, setData } = useAsync(() => patientChartService.getChart(patientId), [patientId]);
  const [kind, setKind] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  if (loading && !chart) return <Spinner />;

  if (error && !chart) {
    // Without the loaded chart (and its version) a save could overwrite newer data.
    return (
      <Card className="border-danger/30 bg-danger-light">
        <p className="text-sm text-danger">
          Couldn&apos;t load the patient chart: {error}.{canEdit ? ' Editing is turned off until it loads.' : ''}
        </p>
        <Button className="mt-2" title="Try again" variant="outline" size="sm" onClick={reload} />
      </Card>
    );
  }

  const assessment = mergeAssessment(chart?.assessment);
  const editable = canEdit && !!chart;

  const openForm = formKind => {
    setDraft(mergeAssessment(chart.assessment));
    setKind(formKind);
  };

  const header = (title, formKind) => (
    <SectionHeader
      className="mt-6"
      title={title}
      onAdd={editable ? () => openForm(formKind) : undefined}
      addIcon={Pencil}
      addLabel="Edit"
    />
  );

  const close = () => {
    if (!saving) setKind(null);
  };

  const save = async e => {
    e?.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const result = await patientChartService.saveSection(patientId, kind, mergeAssessment(draft), chart.version);
      setData(current => ({ ...current, assessment: result.assessment, version: result.version }));
      toast.success('Saved');
      setKind(null);
    } catch (err) {
      toast.error(err.message || 'Could not save');
      // Someone else saved first (409): show their version before the next edit.
      if (err.status === 409 || err.response?.status === 409) {
        setKind(null);
        reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const form = kind ? ASSESSMENT_FORMS[kind] : null;
  const subhead = text => <p className="mt-3 mb-2 text-sm font-semibold text-ink-secondary">{text}</p>;

  return (
    <>
      {header('Complaints', 'complaints')}
      <RecordTable
        columns={FIELD_COLUMNS}
        rows={[{ id: 'complaints', field: 'Chief complaints', record: orDash(assessment.complaints) }, ...recordRows(assessment, RECORD_FIELDS.pain)]}
      />

      {header('History', 'history')}
      <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.history)} />

      {header('Examination', 'examination')}
      {subhead('Observation')}
      <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.observation)} />
      {subhead('Palpation')}
      <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.palpation)} />
      {subhead('Testing')}
      <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.testing)} />

      {header('Diagnosis', 'diagnosis')}
      <RecordTable
        columns={FIELD_COLUMNS}
        rows={[
          { id: 'diagnosis', field: 'Provisional diagnosis', record: orDash(assessment.diagnosis) },
          { id: 'problems', field: 'Problem list', record: orDash(assessment.problemList) },
        ]}
      />

      <Modal
        open={!!form}
        onClose={close}
        size="lg"
        title={(form?.title || 'Edit details').replace(/^Add /, 'Edit ')}
        footer={
          <>
            <Button variant="outline" title="Cancel" onClick={close} disabled={saving} />
            <Button title="Save" type="submit" form="assessment-form" loading={saving} />
          </>
        }>
        <form id="assessment-form" onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          {(form?.fields || []).map(field => (
            <TextField
              key={field.path}
              className={field.multiline ? 'sm:col-span-2' : undefined}
              label={field.label}
              value={String(readPath(draft, field.path) ?? '')}
              onChange={e => setDraft(current => writePath(current, field.path, e.target.value))}
              placeholder={field.placeholder}
              multiline={field.multiline}
            />
          ))}
        </form>
      </Modal>
    </>
  );
}
