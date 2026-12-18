import RecordTable from '../../../components/RecordTable';
import { goalLabel } from '../../../utils/patientAssessment';
import { formatDate } from '../../../utils/date';
import Section, { Subhead } from './Section';
import TreatmentPlans from './TreatmentPlans';
import { FIELD_COLUMNS, PAYMENT_COLUMNS } from './helpers';

/** Treatment goal and plan, treatment plans (sessions), day-wise treatment, payments, re-evaluations and follow-ups. */
export default function TreatmentTab({ vm, act }) {
  const { assessment, chart, suggestedTreatment, paymentRows, plans, patient, doctorsById } = vm;
  const treatment = assessment.treatment;
  const selectedDays = (treatment?.selectedDays || []).map(String);
  const edit = kind => (act.canEditChart ? () => act.openAdd(kind) : undefined);

  const followUpRows = chart.followUps.map(row => ({
    id: row.id,
    date: row.date ? formatDate(row.date) : '—',
    findings: row.findings || '—',
    nextDate: row.nextDate ? formatDate(row.nextDate) : '—',
    remarks: row.remarks || '—',
  }));
  const reevaluationRows = chart.reevaluations.map(row => ({
    id: row.id,
    date: row.date ? formatDate(row.date) : '—',
    pain: row.pain || '—',
    findings: row.findings || '—',
    plan: row.plan || '—',
  }));

  return (
    <>
      <Section title="Treatment" onEdit={edit('treatment')}>
        <div className="grid gap-x-6 lg:grid-cols-2">
          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'goalType', field: 'Goal', record: goalLabel(treatment.goalType) },
              {
                id: 'goal',
                field: goalLabel(treatment.goalType) || 'Goal details',
                record: treatment.goalType === 'long' ? treatment.longTerm : treatment.shortTerm,
              },
              {
                id: 'plan',
                field: 'Treatment plan',
                record: treatment.plan || suggestedTreatment?.goals || suggestedTreatment?.details || suggestedTreatment?.description,
              },
              { id: 'days', field: 'Selected days', record: selectedDays.length ? selectedDays.map(day => `Day ${day}`).join(', ') : '' },
            ]}
          />
          <div>
            <Subhead>Day-wise treatment</Subhead>
            <RecordTable
              columns={[
                { key: 'day', label: 'Day' },
                { key: 'treatment', label: 'Treatment' },
              ]}
              rows={selectedDays.map(day => ({ id: day, day: `Day ${day}`, treatment: treatment?.dayNotes?.[day] || '—' }))}
              empty="No treatment days selected."
            />
          </div>
        </div>
      </Section>

      <TreatmentPlans
        patientId={patient.id}
        plans={plans}
        doctorsById={doctorsById}
        canManage={act.canManagePlans}
        isAdmin={act.isAdmin}
        onChanged={act.reload}
      />

      {act.canSeePayments ? (
        <Section title="Payment" onAdd={act.canAdd ? act.openPayment : undefined}>
          <RecordTable columns={PAYMENT_COLUMNS} rows={paymentRows} empty="No treatment payments yet." />
        </Section>
      ) : null}

      <Section title="Re-evaluation" onAdd={edit('reevaluation')}>
        <RecordTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'pain', label: 'Pain' },
            { key: 'findings', label: 'Findings' },
            { key: 'plan', label: 'Plan' },
          ]}
          rows={reevaluationRows}
          onRowClick={act.canEditChart ? row => act.openEditRow('reevaluation', row) : undefined}
          empty="No re-evaluation recorded."
        />
      </Section>

      <Section title="Follow up" onAdd={edit('followUp')}>
        <RecordTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'findings', label: 'Findings' },
            { key: 'nextDate', label: 'Next follow-up' },
            { key: 'remarks', label: 'Remarks' },
          ]}
          rows={followUpRows}
          onRowClick={act.canEditChart ? row => act.openEditRow('followUp', row) : undefined}
          empty="No follow up recorded."
        />
      </Section>
    </>
  );
}
