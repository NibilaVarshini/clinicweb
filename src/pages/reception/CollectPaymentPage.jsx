import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Banknote, ClipboardList, Pill, Plus, QrCode, Trash2 } from 'lucide-react';
import { Button, Card, ChipFilter, ErrorState, PageHeader, SectionHeader, Select, Spinner, TextField } from '../../components/ui';
import { inputClass } from '../../components/ui/inputClass';
import RecordTable from '../../components/RecordTable';
import MedicinePicker from '../../components/MedicinePicker';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import prescriptionService from '../../services/prescriptionService';
import { buildBill, fallbackChargeType, itemTypeOf, recordPayment } from '../../services/receptionistPaymentService';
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

const visitLabel = visitType => (visitType === 'new' ? 'Registration fee' : visitType === 'treatment' ? 'Treatment payment' : 'Existing patient');

let lineKey = 0;
/** One editable medicine line. `unitPrice` and `qty` are kept as typed (strings). */
const newLine = ({ medicineId = null, description = '', unitPrice = null, dosage = '', frequency = '', duration = '' }) => ({
  key: `med-${(lineKey += 1)}`,
  medicineId,
  description,
  qty: '1',
  unitPrice: unitPrice != null ? String(unitPrice) : '',
  // From the prescription, shown for guidance only (not sent with the payment).
  dosage,
  frequency,
  duration,
});

/** Prescription items -> medicine lines, priced from the catalogue when it has a price. */
const linesFromPrescription = rx =>
  (rx?.items || []).map(item =>
    newLine({
      medicineId: item.medicineId,
      description: item.name,
      unitPrice: item.unitPrice,
      dosage: item.dosage,
      frequency: item.frequency,
      duration: item.duration,
    }),
  );

/** "1 tab · 1-0-1 · 5 days" for a prescribed line; '' when it has no details. */
const rxDetails = line => {
  const duration = String(line.duration || '').trim();
  return [line.dosage, line.frequency, /^\d+$/.test(duration) ? `${duration} day${duration === '1' ? '' : 's'}` : duration]
    .map(part => String(part || '').trim())
    .filter(Boolean)
    .join(' · ');
};

const lineProblem = line => {
  if (!line.description.trim()) return 'name';
  if (!(Number(line.qty) > 0)) return 'qty';
  if (!(Number(line.unitPrice) > 0)) return 'price';
  return null;
};

/**
 * Collect a registration, consultation or treatment payment. Registration and
 * consultation bills can also carry medicines (qty × price, no GST), pre-filled
 * from the visit's prescription.
 * Query: ?patientId=…&visitType=new|old|treatment&chargeId=…&doctorId=…&appointmentId=…
 */
export default function CollectPaymentPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const patientId = params.get('patientId');
  const chargeId = params.get('chargeId');
  const appointmentId = params.get('appointmentId');
  const visitTypeQuery = chargeId ? 'treatment' : params.get('visitType') === 'old' ? 'old' : 'new';
  const [doctorId, setDoctorId] = useState(params.get('doctorId') || '');
  const [mode, setMode] = useState('UPI');
  const [upiMobile, setUpiMobile] = useState('');
  const [saving, setSaving] = useState(false);
  const [includeFee, setIncludeFee] = useState(true);
  // null until the desk edits the medicines; until then the visit's prescription is shown.
  const [editedLines, setEditedLines] = useState(null);
  const [loadedRx, setLoadedRx] = useState(null);
  const [loadingRx, setLoadingRx] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const { data, loading, error, reload } = useAsync(async () => {
    if (!patientId) throw new Error('Choose a patient first: open the patient and use Collect payment.');
    const [patient, doctors, appointments, charge, template, prescription] = await Promise.all([
      patientService.get(patientId),
      doctorService.list().catch(() => []),
      appointmentService.listByPatient(patientId).catch(() => []),
      chargeId ? getCharge(chargeId) : Promise.resolve(null),
      getPrintTemplate(),
      appointmentId && !chargeId ? prescriptionService.getByAppointment(appointmentId).catch(() => null) : Promise.resolve(null),
    ]);
    if (chargeId && !charge) throw new Error('Treatment payment not found');
    if (charge && charge.status === 'Paid') throw new Error('This treatment payment is already collected');
    return { patient, doctors: doctors || [], appointments: appointments || [], charge, template, prescription };
  }, [patientId, chargeId, appointmentId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill the UPI number with the patient's phone once loaded
    if (data?.patient?.phone && !upiMobile) setUpiMobile(data.patient.phone);
  }, [data, upiMobile]);

  const visitLines = useMemo(() => linesFromPrescription(data?.prescription), [data]);
  const lines = editedLines ?? visitLines;
  const setLines = next => setEditedLines(typeof next === 'function' ? next(lines) : next);
  const rxShown = loadedRx || (editedLines === null ? data?.prescription : null) || null;

  const doctors = data?.doctors;
  const defaultDoctorId = useMemo(() => {
    if (data?.charge?.doctorId) return data.charge.doctorId;
    if (doctorId) return doctorId;
    if (data?.prescription?.doctorId) return data.prescription.doctorId;
    const upcoming = [...(data?.appointments || [])]
      .filter(a => a.date >= todayISO() && a.status !== 'cancelled')
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
    return upcoming?.doctorId || doctors?.[0]?.id || '';
  }, [doctorId, data, doctors]);

  const selectedDoctor = (doctors || []).find(d => String(d.id) === String(defaultDoctorId));
  const registrationCharge = data?.charge?.treatment === 'Registration fee';
  const revisitCharge = data?.charge?.treatment === 'Visit fee';
  const visitType = registrationCharge ? 'new' : revisitCharge ? 'old' : visitTypeQuery;
  const withMedicines = visitType !== 'treatment';
  const fee =
    visitType === 'treatment'
      ? Number(data?.charge?.amount || 0)
      : visitType === 'new'
        ? Number(data?.charge?.amount || 500)
        : Number(data?.charge?.amount || 50);
  const feeLabel = fallbackChargeType(visitType);

  const items = withMedicines
    ? [
        ...(includeFee ? [{ type: itemTypeOf(visitType), description: feeLabel, qty: 1, unitPrice: fee }] : []),
        ...lines.map(l => ({
          type: 'medicine',
          medicineId: l.medicineId,
          description: l.description.trim(),
          qty: Number(l.qty) || 0,
          unitPrice: Number(l.unitPrice) || 0,
        })),
      ]
    : undefined;

  const bill = buildBill({
    visitType,
    fee,
    chargeType: visitType === 'treatment' ? data?.charge?.treatment || 'Treatment fee' : undefined,
    gstRate: data?.template?.gstRate,
    items,
  });

  const updateLine = (key, patch) => setLines(ls => ls.map(l => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = key => setLines(ls => ls.filter(l => l.key !== key));
  const addMedicine = medicine =>
    setLines(ls => [...ls, newLine({ medicineId: medicine.id || null, description: medicine.name, unitPrice: medicine.price })]);

  const loadLatestPrescription = async () => {
    setLoadingRx(true);
    try {
      const latest = (await prescriptionService.listByPatient(patientId)).find(rx => rx.items.length);
      if (!latest) {
        toast.error('No prescription found for this patient');
        return;
      }
      setEditedLines(linesFromPrescription(latest));
      setLoadedRx(latest);
      toast.success(`Loaded ${latest.items.length} medicine${latest.items.length === 1 ? '' : 's'} from ${formatDate(latest.date)}`);
    } catch (e) {
      toast.error(e.message || 'Could not load the prescription');
    } finally {
      setLoadingRx(false);
    }
  };

  const collect = async () => {
    const needsDoctorFee = visitType === 'old' && (!withMedicines || includeFee);
    if (needsDoctorFee && !selectedDoctor) {
      toast.error('Select the doctor for the consultation fee');
      return;
    }
    if (visitType === 'treatment' && !data?.charge) {
      toast.error('Treatment payment not found');
      return;
    }
    if (withMedicines) {
      const bad = lines.find(lineProblem);
      if (bad) {
        setShowErrors(true);
        toast.error(`Enter the quantity and price for ${bad.description.trim() || 'every medicine'}`);
        return;
      }
      if (!items.length) {
        toast.error(`Add the ${feeLabel.toLowerCase()} or a medicine`);
        return;
      }
    }
    if (!(bill.total > 0)) {
      toast.error('The amount to collect must be greater than 0');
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
        appointmentId: appointmentId || '',
        mode,
        upiMobile: mode === 'UPI' ? upiMobile.trim() : '',
        ...bill,
      });
      if (!saved?.id || saved.id === 'undefined') {
        // Saved on the server, but the response did not say which payment it is.
        toast.error('Payment saved, but the bill could not be opened. Find it under Payments.');
        navigate(paths.payments, { replace: true });
        return;
      }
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
  const pct = rate => `${(Number(rate || 0) * 100).toFixed(0)}%`;

  const summaryRows = bill.items
    ? [
        { id: 'fees', field: 'Fees (GST applicable)', record: rupees(bill.taxable) },
        { id: 'cgst', field: `CGST (${pct(bill.cgstRate)})`, record: rupees(bill.cgst) },
        { id: 'sgst', field: `SGST (${pct(bill.sgstRate)})`, record: rupees(bill.sgst) },
        { id: 'meds', field: 'Medicines (no GST)', record: rupees(bill.medicinesTotal) },
        { id: 'total', field: 'Total amount', record: rupees(bill.total) },
      ]
    : [
        { id: 'charge', field: 'Charge', record: bill.chargeType },
        { id: 'fee', field: bill.chargeType, record: rupees(bill.fee) },
        { id: 'cgst', field: `CGST (${pct(bill.cgstRate)})`, record: rupees(bill.cgst) },
        { id: 'sgst', field: `SGST (${pct(bill.sgstRate)})`, record: rupees(bill.sgst) },
        { id: 'gst', field: `GST (${pct(bill.gstRate)})`, record: rupees(bill.gst) },
        { id: 'total', field: 'Total amount', record: rupees(bill.total) },
      ];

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

          {withMedicines ? (
            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-secondary">Bill items</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" icon={ClipboardList} title="Load latest prescription" loading={loadingRx} onClick={loadLatestPrescription} />
                  <Button size="sm" variant="soft" icon={Plus} title="Add medicine" onClick={() => setPickerOpen(true)} />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 rounded-lg bg-surface-alt px-3 py-2 text-sm">
                <span className="flex items-center gap-2">
                  <input type="checkbox" className="size-4 accent-primary" checked={includeFee} onChange={e => setIncludeFee(e.target.checked)} />
                  <span>
                    <span className="font-medium">{feeLabel}</span>
                    {visitType === 'old' && selectedDoctor ? <span className="text-ink-muted"> · {selectedDoctor.name}</span> : null}
                    <span className="block text-xs text-ink-muted">GST {pct(bill.gstRate)} applies</span>
                  </span>
                </span>
                <span className={includeFee ? 'font-semibold' : 'text-ink-muted line-through'}>{rupees(fee)}</span>
              </label>

              {rxShown ? (
                <p className="text-xs text-ink-muted">
                  Medicines from the prescription of {formatDate(rxShown.date)}
                  {rxShown.doctor?.name ? ` · ${rxShown.doctor.name}` : ''}. Set the quantity and check each price.
                </p>
              ) : appointmentId && editedLines === null ? (
                <p className="text-xs text-ink-muted">No prescription was written for this visit.</p>
              ) : null}

              {lines.length ? (
                <div className="flex flex-col gap-2">
                  <div className="hidden grid-cols-[1fr_4.5rem_6rem_5.5rem_2rem] gap-2 px-1 text-xs font-medium text-ink-muted sm:grid">
                    <span>Medicine (no GST)</span>
                    <span>Qty</span>
                    <span>Price (₹)</span>
                    <span className="text-right">Amount</span>
                    <span />
                  </div>
                  {lines.map(line => {
                    const qtyBad = showErrors && !(Number(line.qty) > 0);
                    const priceBad = showErrors && !(Number(line.unitPrice) > 0);
                    const amount = (Number(line.qty) || 0) * (Number(line.unitPrice) || 0);
                    const details = rxDetails(line);
                    return (
                      <div key={line.key} className="grid grid-cols-[1fr_4.5rem_6rem_5.5rem_2rem] items-center gap-2">
                        <span className="flex min-w-0 items-center gap-2 text-sm">
                          <Pill className="size-4 shrink-0 text-primary" />
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate" title={line.description}>
                              {line.description}
                            </span>
                            {details ? (
                              <span className="truncate text-xs text-ink-muted" title={details}>
                                {details}
                              </span>
                            ) : null}
                          </span>
                        </span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          aria-label={`Quantity of ${line.description}`}
                          value={line.qty}
                          onChange={e => updateLine(line.key, { qty: e.target.value })}
                          className={inputClass(qtyBad)}
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          aria-label={`Price of ${line.description}`}
                          placeholder="Price"
                          value={line.unitPrice}
                          onChange={e => updateLine(line.key, { unitPrice: e.target.value })}
                          className={inputClass(priceBad)}
                        />
                        <span className="text-right text-sm font-medium">{rupees(amount)}</span>
                        <button
                          type="button"
                          onClick={() => removeLine(line.key)}
                          aria-label={`Remove ${line.description}`}
                          className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-light hover:text-danger">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    );
                  })}
                  {lines.some(l => !l.unitPrice) ? (
                    <p className="text-xs text-warning">Medicines without a catalogue price need a price before collecting.</p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">No medicines on this bill. Use Add medicine or Load latest prescription.</p>
              )}
            </Card>
          ) : null}

          <RecordTable columns={FIELD_COLUMNS} rows={summaryRows} />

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

      {withMedicines ? <MedicinePicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={addMedicine} showPrice /> : null}
    </>
  );
}
