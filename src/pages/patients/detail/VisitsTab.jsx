import ConsultationTimeline from '../../../components/ConsultationTimeline';
import PrescriptionCard from '../../../components/PrescriptionCard';
import RecordTable from '../../../components/RecordTable';
import Section, { Muted } from './Section';

/** Consultation history, session history and every prescription. */
export default function VisitsTab({ vm, act }) {
  const { consultations, prescriptions, doctorsById, sessionRows } = vm;
  return (
    <>
      {act.canSeeClinical ? (
        <Section title="Consultation history" onAdd={act.canAdd ? act.addConsultation : undefined}>
          {consultations.length ? (
            <ConsultationTimeline
              items={consultations}
              doctorsById={doctorsById}
              onItemClick={act.canOpenConsultation ? c => act.openConsultation(c.appointmentId) : undefined}
            />
          ) : (
            <Muted>No consultations yet.</Muted>
          )}
        </Section>
      ) : null}

      {sessionRows.length || act.canAdd ? (
        <Section title="Session history" onAdd={act.canAdd ? act.addConsultation : undefined}>
          <RecordTable
            columns={[
              { key: 'day', label: 'Day' },
              { key: 'diagnostics', label: 'Diagnostics' },
              { key: 'prognosis', label: 'Prognosis' },
              { key: 'improvement', label: 'Improvement' },
            ]}
            rows={sessionRows}
            onRowClick={act.canAdd ? row => row.appointmentId && act.openConsultation(row.appointmentId) : undefined}
            empty="No sessions yet."
          />
        </Section>
      ) : null}

      {act.canSeeRx ? (
        <Section title="Overall prescriptions" onAdd={act.canAdd ? act.addPrescription : undefined}>
          {prescriptions.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {prescriptions.map(rx => (
                <PrescriptionCard key={rx.id} prescription={rx} doctor={doctorsById[rx.doctorId]} onClick={() => act.openPrescription(rx.id)} />
              ))}
            </div>
          ) : (
            <Muted>No prescriptions yet.</Muted>
          )}
        </Section>
      ) : null}
    </>
  );
}
