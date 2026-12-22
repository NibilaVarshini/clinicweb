import { IndianRupee } from 'lucide-react';
import { Button } from '../../../components/ui';
import RecordTable from '../../../components/RecordTable';
import VisitVitals from '../../../components/VisitVitals';
import { ageFromDOB, formatDate } from '../../../utils/date';
import Section from './Section';
import { FIELD_COLUMNS, PAYMENT_COLUMNS } from './helpers';

/** Patient details, contact, personal info, emergency contact; payments for non-clinical staff. */
export default function OverviewTab({ vm, act }) {
  const { patient, assessment, latestVitals, assigned, emergency, paymentRows, charges } = vm;
  const age = ageFromDOB(patient.dob);
  const height = assessment.height || latestVitals.height;
  const weight = assessment.weight || latestVitals.weight;
  const pending = (charges || []).find(charge => charge.status !== 'Paid');

  return (
    <div className="grid gap-x-6 lg:grid-cols-2">
      <Section title="Patient details" onEdit={act.canEditPatient ? act.editPatient : undefined}>
        <RecordTable
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'name', field: 'Name', record: patient.name },
            { id: 'age', field: 'Age', record: age !== '' ? `${age} yrs` : '—' },
            { id: 'sex', field: 'Sex', record: patient.gender },
            { id: 'id', field: 'Patient ID number', record: patient.patientCode },
          ]}
        />
      </Section>

      {act.canSeeVitals ? (
        <Section title="Latest vitals">
          <VisitVitals vitals={vm.vitalsRecord} />
        </Section>
      ) : null}

      <Section title="Contact details" onEdit={act.canEditChart ? () => act.openAdd('contact') : undefined}>
        <RecordTable
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'm1', field: 'Mobile 1', record: patient.phone },
            { id: 'm2', field: 'Mobile 2', record: assessment.contact2 },
            { id: 'address', field: 'Address', record: patient.address },
            { id: 'occupation', field: 'Occupation', record: assessment.occupation },
            {
              id: 'hw',
              field: 'Height and weight',
              record: [height ? `${height} cm` : null, weight ? `${weight} kg` : null].filter(Boolean).join(' · '),
            },
          ]}
        />
      </Section>

      <Section title="Patient personal info" onEdit={act.canEditPatient ? act.editPatient : undefined}>
        <RecordTable
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'phone', field: 'Phone', record: patient.phone },
            { id: 'email', field: 'Email', record: patient.email },
            { id: 'dob', field: 'Date of birth', record: formatDate(patient.dob) },
            { id: 'gender', field: 'Gender', record: patient.gender },
            { id: 'blood', field: 'Blood group', record: patient.bloodGroup },
            { id: 'address', field: 'Address', record: patient.address },
            { id: 'doctor', field: 'Assigned doctor', record: assigned?.name },
            { id: 'registered', field: 'Registered', record: formatDate(patient.registeredOn) },
          ]}
        />
      </Section>

      <Section title="Emergency contact" onEdit={act.canEditPatient ? act.editPatient : undefined}>
        <RecordTable
          columns={FIELD_COLUMNS}
          rows={[
            {
              id: 'ename',
              field: 'Name',
              record: emergency.name ? (emergency.relation ? `${emergency.name} (${emergency.relation})` : emergency.name) : '',
            },
            { id: 'ephone', field: 'Phone', record: emergency.phone },
          ]}
        />
      </Section>

      {act.canSeePayments && !act.canSeeClinical ? (
        <Section title="Payment">
          <RecordTable columns={PAYMENT_COLUMNS} rows={paymentRows} empty="No treatment payments yet." />
          {act.canCollect && pending ? (
            <Button className="mt-3" icon={IndianRupee} title="Collect pending payment" onClick={() => act.collectCharge(pending)} />
          ) : null}
        </Section>
      ) : null}
    </div>
  );
}
