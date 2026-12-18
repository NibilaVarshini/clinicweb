import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Banknote, QrCode } from 'lucide-react';
import { Button, Card, ChipFilter, ErrorState, PageHeader, SectionHeader, Select, Spinner, TextField } from '../../components/ui';
import RecordTable from '../../components/RecordTable';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import { buildBill, recordPayment } from '../../services/receptionistPaymentService';
import { getCharge } from '../../services/patientChargeService';
import { getPrintTemplate } from '../../services/billingApi';
import { ageFromDOB, formatDate, todayISO } from '../../utils/date';
import { rupees } from '../../utils/format';
import paths from '../../routes/paths';

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field' },
  { key: 'record', label: 'Record' },
];

const MODE_OPTIONS = [
  { label: 'UPI', value: 'UPI' },
  // COD at the desk is stored as Cash.
  { label: 'COD', value: 'Cash' },
];

const visitLabel = visitType => (visitType === 'new' ? 'New patient' : visitType === 'treatment' ? 'Treatment payment' : 'Existing patient');

/**
 * Collect a registration, consultation or treatment payment.
 * Query: ?patientId=…&visitType=new|old|treatment&chargeId=…&doctorId=…
 */
export default function CollectPaymentPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const patientId = params.get('patientId');
  const chargeId = params.get('chargeId');
  const visitType = chargeId ? 'treatment' : params.get('visitType') === 'old' ? 'old' : 'new';
  const [doctorId, setDoctorId] = useState(params.get('doctorId') || '');
  const [mode, setMode] = useState('UPI');
  const [upiMobile, setUpiMobile] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsync(async () => {
    if (!patientId) throw new Error('Choose a patient first: open the patient and use Collect payment.');
    const [patient, doctors, appointments, charge, template] = await Promise.all([
      patientService.get(patientId),
      doctorService.list().catch(() => []),
      appointmentService.listByPatient(patientId).catch(() => []),
      chargeId ? getCharge(chargeId) : Promise.resolve(null),
      getPrintTemplate(),
    ]);
    if (chargeId && !charge) throw new Error('Treatment payment not found');
    if (charge && charge.status === 'Paid') throw new Error('This treatment payment is already collected');
    return { patient, doctors: doctors || [], appointments: appointments || [], charge, template };
  }, [patientId, chargeId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill the UPI number with the patient's phone once loaded
    if (data?.patient?.phone && !upiMobile) setUpiMobile(data.patient.phone);
  }, [data, upiMobile]);

  const doctors = data?.doctors;
  const defaultDoctorId = useMemo(() => {
    if (data?.charge?.doctorId) return data.charge.doctorId;
    if (doctorId) return doctorId;
    const upcoming = [...(data?.appointments || [])]
      .filter(a => a.date >= todayISO() && a.status !== 'cancelled')
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
    return upcoming?.doctorId || doctors?.[0]?.id || '';
  }, [doctorId, data, doctors]);

  const selectedDoctor = (doctors || []).find(d => String(d.id) === String(defaultDoctorId));
  const fee =
    visitType === 'treatment'
      ? Number(data?.charge?.amount || 0)
      : visitType === 'new'
        ? Number(data?.template?.registrationFee || 0)
        : Number(selectedDoctor?.consultationFee || 0);
  const bill = buildBill({
    visitType,
    fee,
    chargeType: visitType === 'treatment' ? data?.charge?.treatment || 'Treatment fee' : undefined,
    gstRate: data?.template?.gstRate,
  });

  const collect = async () => {
    if (visitType === 'old' && !selectedDoctor) {
      toast.error('Select the doctor for the consultation fee');
      return;
    }
    if (visitType === 'treatment' && !data?.charge) {
      toast.error('Treatment payment not found');
      return;
    }
    if (mode === 'UPI' && !/^\+?[\d\s-]{10,15}$/.test(upiMobile.trim())) {
      toast.error('Enter the mobile number used for UPI');
      return;
    }
    setSaving(true);
    try {
      const age = ageFromDOB(data.patient.dob);
      const saved = await recordPayment({
        patientId,
        patientName: data.patient.name,
        patientCode: data.patient.patientCode,
        patientPhone: data.patient.phone || '',
        patientGender: data.patient.gender || '',
        patientAge: age !== '' ? String(age) : '',
        patientAddress: data.patient.address || '',
        visitType,
        doctorId: data.charge?.doctorId || selectedDoctor?.id || null,
        doctorName: data.charge?.doctorName || selectedDoctor?.name || '',
        chargeId: data.charge?.id || '',
        mode,
        upiMobile: mode === 'UPI' ? upiMobile.trim() : '',
        ...bill,
      });
      toast.success(`Payment collected · ${rupees(saved.total)} · ${saved.billNo}`);
      navigate(paths.paymentBill(saved.id), { replace: true });
    } catch (e) {
      toast.error(e.message || 'Could not record the payment');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Payment" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Payment" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const patient = data.patient;
  const age = ageFromDOB(patient.dob);

  return (
    <>
      <PageHeader title="Payment" subtitle={visitLabel(visitType)} back />
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHeader title="Patient details" />
          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'name', field: 'Name', record: patient.name },
              { id: 'code', field: 'Patient ID', record: patient.patientCode },
              { id: 'phone', field: 'Phone', record: patient.phone },
              { id: 'age', field: 'Age', record: age !== '' ? `${age} yrs` : '' },
              { id: 'gender', field: 'Gender', record: patient.gender },
              { id: 'address', field: 'Address', record: patient.address },
              { id: 'registered', field: 'Registered', record: formatDate(patient.registeredOn) },
              { id: 'visit', field: 'Visit type', record: visitType === 'old' ? 'Old patient' : visitLabel(visitType) },
            ]}
          />
        </section>

        <section className="flex flex-col gap-4">
          <SectionHeader title="Payment" className="mb-0" />
          {visitType === 'old' || visitType === 'treatment' ? (
            <Select
              label="Doctor"
              value={String(defaultDoctorId || '')}
              options={(doctors || []).map(d => ({
                label: d.consultationFee ? `${d.name} · Consultation fee ${rupees(d.consultationFee)}` : `${d.name} · ${d.specialization || ''}`,
                value: String(d.id),
              }))}
              onValueChange={setDoctorId}
              placeholder="Select doctor"
              disabled={visitType === 'treatment' && !!data.charge?.doctorId}
            />
          ) : null}

          <RecordTable
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'charge', field: 'Charge', record: bill.chargeType },
              { id: 'fee', field: bill.chargeType, record: rupees(bill.fee) },
              { id: 'cgst', field: `CGST (${(bill.cgstRate * 100).toFixed(0)}%)`, record: rupees(bill.cgst) },
              { id: 'sgst', field: `SGST (${(bill.sgstRate * 100).toFixed(0)}%)`, record: rupees(bill.sgst) },
              { id: 'gst', field: `GST (${(bill.gstRate * 100).toFixed(0)}%)`, record: rupees(bill.gst) },
              { id: 'total', field: 'Total amount', record: rupees(bill.total) },
            ]}
          />

          <Card className="flex flex-col gap-3">
            <p className="text-sm font-semibold text-ink-secondary">Payment method</p>
            <ChipFilter options={MODE_OPTIONS} value={mode} onChange={setMode} />
            <p className="flex items-center gap-2 text-sm text-ink-secondary">
              {mode === 'UPI' ? <QrCode className="size-4 text-primary" /> : <Banknote className="size-4 text-primary" />}
              {mode === 'UPI' ? 'Collect by UPI' : 'Collect cash at the desk'}
            </p>
            {mode === 'UPI' ? (
              <TextField
                label="Mobile number"
                type="tel"
                value={upiMobile}
                onChange={e => setUpiMobile(e.target.value)}
                placeholder="Mobile number used for UPI"
              />
            ) : null}
          </Card>

          <Button size="lg" block title={`Collect ${rupees(bill.total)}`} loading={saving} onClick={collect} />
        </section>
      </div>
    </>
  );
}
