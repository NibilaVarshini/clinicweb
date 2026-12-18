import { Button, Card } from '../../../components/ui';
import RecordTable from '../../../components/RecordTable';
import { RECORD_FIELDS, recordRows } from '../../../utils/patientAssessment';
import Section, { Subhead } from './Section';
import { FIELD_COLUMNS } from './helpers';

/** Complaints, history, allergies & medical history, examination and diagnosis. */
export default function AssessmentTab({ vm, act }) {
  const { assessment, chartError, complaintsText, diagnosisText, allergies, recordedHistory, medicalHistory, latestConsult } = vm;
  const edit = kind => (act.canEditChart ? () => act.openAdd(kind) : undefined);

  const observationFromConsult = latestConsult?.observations || '';
  const testingFromConsult = [
    latestConsult?.mobility?.rangeOfMotion,
    latestConsult?.mobility?.specialTests,
    latestConsult?.mobility?.gait,
    latestConsult?.mobility?.strength,
  ]
    .filter(Boolean)
    .join(' · ');
  const allergyText = allergies.length ? allergies.join(', ') : 'None known';

  return (
    <>
      {chartError ? (
        // Without the loaded chart (and its version) edits could overwrite data, so editing stays off.
        <Card className="mb-5 border-danger/30 bg-danger-light">
          <p className="text-sm text-danger">
            Couldn&apos;t load the patient chart: {chartError}.{act.canAdd ? ' Editing is turned off until it loads.' : ''}
          </p>
          <Button className="mt-2" title="Try again" variant="outline" size="sm" onClick={act.reload} />
        </Card>
      ) : null}

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Complaints" onEdit={edit('complaints')}>
          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[{ id: 'complaints', field: 'Chief complaints', record: complaintsText }, ...recordRows(assessment, RECORD_FIELDS.pain)]}
          />
        </Section>

        <Section title="History" onEdit={edit('history')}>
          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[
              ...recordRows(assessment, RECORD_FIELDS.history, { 'history.past': medicalHistory.join(', ') }),
              { id: 'allergies', field: 'Allergies', record: allergyText },
            ]}
          />
        </Section>

        <Section title="Allergies & medical history" onEdit={edit('medicalInfo')}>
          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'allergyList', field: 'Allergies', record: allergyText },
              { id: 'pastConditions', field: 'Past conditions', record: recordedHistory.length ? recordedHistory.join(', ') : 'None recorded' },
            ]}
          />
        </Section>

        <Section title="Diagnosis" onEdit={edit('diagnosis')}>
          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'diagnosis', field: 'Provisional diagnosis', record: diagnosisText },
              { id: 'problems', field: 'Problem list', record: assessment.problemList },
            ]}
          />
        </Section>
      </div>

      <Section title="Examination" onEdit={edit('examination')}>
        <div className="grid gap-x-6 lg:grid-cols-3">
          <div>
            <Subhead>Observation</Subhead>
            <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.observation, { 'observation.posture': observationFromConsult })} />
          </div>
          <div>
            <Subhead>Palpation</Subhead>
            <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.palpation)} />
          </div>
          <div>
            <Subhead>Testing</Subhead>
            <RecordTable columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.testing, { 'testing.special': testingFromConsult })} />
          </div>
        </div>
      </Section>
    </>
  );
}
