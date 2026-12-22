import RecordTable from '../../../components/RecordTable';
import { goalLabel } from '../../../utils/patientAssessment';
import { formatDate } from '../../../utils/date';
import Section, { Subhead } from './Section';
import TreatmentPlans from './TreatmentPlans';
import { FIELD_COLUMNS, PAYMENT_COLUMNS } from './helpers';

/** Treatment goal and plan, treatment plans (sessions), day-wise treatment, payments, re-evaluations and follow-ups. */
export default function TreatmentTab({ vm, act }) {
  const { assessment, chart, suggestedTreatment, paymentRows, plans, patient, doctorsById } = vm;
  const plansSection = (
    <TreatmentPlans
      patientId={patient.id}
      plans={plans}
      doctorsById={doctorsById}
      canManage={act.canManagePlans}
      canRecord={act.canRecordSessions}
      isAdmin={act.isAdmin}
      onChanged={act.reload}
    />
  );
  // Nurses cannot read the chart (the API answers 403): they get the plans and record sessions.
  if (!act.canSeeClinical) return plansSection;

  const treatment = assessment.treatment;
  const selectedDays = (treatment?.selectedDays || []).map(String);
  const edit = kind => (act.canEditChart ? () => act.openAdd(kind) : undefined);

  // Sessions the nurse recorded on the current plan (active, else the latest): Session N fills Day N.
  const currentPlan = plans.find(p => p.status === 'active') || plans[0];
  const sessionByDay = Object.fromEntries((currentPlan?.progress || []).map(s => [String(s.session), s]));
  const days = [...new Set([...selectedDays, ...Object.keys(sessionByDay)])].sort((a, b) => Number(a) - Number(b));
  const dayRows = days.map(day => {
    const session = sessionByDay[day];
    return {
      id: day,
      day: `Day ${day}`,
      treatment: treatment?.dayNotes?.[day],
      doneOn: session?.date ? formatDate(session.date) : '',
      pain: session?.painScore != null ? `${session.painScore}/10` : '',
      note: session?.note,
      recordedBy: session ? session.recordedBy : '',
    };
  });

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
        <Subhead>Day-wise treatment{currentPlan ? ` · ${currentPlan.title}` : ''}</Subhead>
        <RecordTable
          columns={[
            { key: 'day', label: 'Day' },
            { key: 'treatment', label: 'Planned treatment' },
            { key: 'doneOn', label: 'Done on' },
            { key: 'pain', label: 'Pain' },
            { key: 'note', label: 'Note' },
            { key: 'recordedBy', label: 'Recorded by' },
          ]}
          rows={dayRows}
          empty="No treatment days selected or sessions recorded yet."
        />
      </Section>

      {plansSection}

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
