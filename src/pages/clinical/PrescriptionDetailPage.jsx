import { useState } from 'react';
import { Activity, Pencil, Printer, Share2 } from 'lucide-react';
import { Button, Card, ErrorState, PageHeader, Spinner } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDetail from '../../hooks/useDetail';
import prescriptionService from '../../services/prescriptionService';
import { printHtml } from '../../services/printService';
import { ROLES } from '../../constants/roles';
import { PERMISSIONS } from '../../constants/permissions';
import { CLINIC } from '../../config/config';
import { formatDate, ageFromDOB } from '../../utils/date';
import paths from '../../routes/paths';

const esc = v =>
  String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const patientLine = patient =>
  [patient.patientCode, patient.gender, patient.dob ? `${ageFromDOB(patient.dob)} yrs` : null].filter(Boolean).join(' · ');

/** The prescription as a printable A4 Rx pad. */
function prescriptionHtml(rx, patient, doctor) {
  const items = rx.items
    .map(
      (item, i) => `
      <li>
        <div class="name">${i + 1}. ${esc(item.name)}</div>
        <div class="dose">${esc([item.dosage, item.frequency, item.duration].filter(Boolean).join(' · '))}</div>
        ${item.instructions ? `<div class="note">${esc(item.instructions)}</div>` : ''}
      </li>`,
    )
    .join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Prescription</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: Inter, Arial, sans-serif; color: #14233a; font-size: 13px; }
  header { display: flex; gap: 12px; align-items: center; border-bottom: 2px solid #0e9f9a; padding-bottom: 12px; }
  .logo { width: 40px; height: 40px; border-radius: 10px; background: #0e9f9a; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 20px; }
  h1 { margin: 0; font-size: 18px; } .muted { color: #8494a7; font-size: 12px; }
  .meta { display: flex; gap: 24px; margin: 16px 0 8px; } .meta > div { flex: 1; }
  .label { text-transform: uppercase; font-size: 11px; color: #8494a7; letter-spacing: .04em; }
  .value { font-weight: 600; font-size: 14px; }
  .rx { font-size: 30px; color: #0e9f9a; margin: 12px 0 4px; }
  ul { list-style: none; padding: 0; margin: 0; } li { padding: 8px 0; border-bottom: 1px dashed #e3e9ef; }
  .name { font-weight: 600; } .dose { color: #4a5b70; } .note { color: #8494a7; font-style: italic; }
  .notes { margin-top: 16px; } .sign { margin-top: 56px; text-align: right; }
  .sign span { display: inline-block; border-top: 1px solid #14233a; padding-top: 4px; min-width: 180px; text-align: center; }
</style></head><body>
<header><div class="logo">+</div><div><h1>${esc(CLINIC.name)}</h1><div class="muted">${esc(CLINIC.address)}</div><div class="muted">${esc(CLINIC.phone)}</div></div></header>
<div class="meta">
  <div><div class="label">Doctor</div><div class="value">${esc(doctor.name)}</div><div class="muted">${esc(doctor.qualification)}</div></div>
  <div><div class="label">Patient</div><div class="value">${esc(patient.name)}</div><div class="muted">${esc(patientLine(patient))}</div></div>
</div>
<div class="muted">Date: ${esc(formatDate(rx.date))}${rx.version > 1 ? ` · Revision v${esc(rx.version)}` : ''}</div>
<div class="rx">&#8478;</div>
<ul>${items}</ul>
${rx.notes ? `<div class="notes"><div class="label">Notes</div><div>${esc(rx.notes)}</div></div>` : ''}
<div class="sign"><span>${esc(doctor.name)}</span></div>
</body></html>`;
}

/** Prescription preview laid out like a printed Rx pad, with Share and Print. */
export default function PrescriptionDetailPage() {
  const { user, can } = useAuth();
  const toast = useToast();
  const [sharing, setSharing] = useState(false);

  const { data, loading, error, reload } = useDetail(async id => {
    if (!can(PERMISSIONS.PRESCRIPTION_VIEW)) throw new Error('You do not have access to prescriptions.');
    const rx = await prescriptionService.get(id);
    if (user.role === ROLES.PATIENT && rx.patientId !== String(user.patientId)) {
      throw new Error('You do not have access to this prescription.');
    }
    // The API includes the patient and doctor, so no extra lookups are needed.
    return { rx, patient: rx.patient || {}, doctor: rx.doctor || {} };
  });

  const share = async () => {
    setSharing(true);
    try {
      const copied = await prescriptionService.share(data.rx, { patient: data.patient, doctor: data.doctor });
      if (copied) toast.success('Prescription copied to the clipboard');
      else toast.error('Could not copy the prescription');
    } catch (e) {
      toast.error(e.message || 'Could not share prescription');
    } finally {
      setSharing(false);
    }
  };

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Prescription" back />
        <Spinner />
      </>
    );
  }
  if (error && !data) {
    return (
      <>
        <PageHeader title="Prescription" back />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const { rx, patient, doctor } = data;
  // Admin may edit any prescription; a doctor only their own (the server checks too).
  const canEdit =
    can(PERMISSIONS.PRESCRIPTION_EDIT) &&
    !!rx.consultationId &&
    (user.role === ROLES.ADMIN || (user.doctorId != null && String(user.doctorId) === rx.doctorId));

  const print = () => printHtml(prescriptionHtml(rx, patient, doctor), `Prescription ${formatDate(rx.date)}`);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Prescription"
        subtitle={formatDate(rx.date)}
        back
        actions={
          <>
            {canEdit ? <Button variant="outline" icon={Pencil} title="Edit" to={paths.prescriptionEdit(rx.consultationId)} /> : null}
            <Button variant="outline" icon={Printer} title="Print" onClick={print} />
            <Button icon={Share2} title="Copy as text" onClick={share} loading={sharing} />
          </>
        }
      />

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b-2 border-primary pb-4">
          <span className="rounded-xl bg-primary p-2.5 text-white">
            <Activity className="size-6" />
          </span>
          <div>
            <p className="text-lg font-bold">{CLINIC.name}</p>
            <p className="text-xs text-ink-muted">{CLINIC.address}</p>
            <p className="text-xs text-ink-muted">{CLINIC.phone}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs tracking-wide text-ink-muted uppercase">Doctor</p>
            <p className="font-semibold">{doctor.name}</p>
            <p className="text-xs text-ink-muted">{doctor.qualification}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-ink-muted uppercase">Patient</p>
            <p className="font-semibold">{patient.name}</p>
            <p className="text-xs text-ink-muted">{patientLine(patient)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-ink-secondary">
          Date: {formatDate(rx.date)}
          {rx.version > 1 ? `  ·  Revision v${rx.version}` : ''}
        </p>

        <p className="mt-4 text-3xl text-primary">℞</p>
        <ol className="divide-y divide-dashed divide-border">
          {rx.items.map((item, i) => (
            <li key={`${item.medicineId}-${i}`} className="py-3">
              <p className="font-semibold">
                {i + 1}. {item.name}
              </p>
              <p className="text-sm text-ink-secondary">
                {item.dosage} · {item.frequency} · {item.duration}
              </p>
              {item.instructions ? <p className="text-sm text-ink-muted italic">{item.instructions}</p> : null}
            </li>
          ))}
        </ol>

        {rx.notes ? (
          <div className="mt-5 rounded-lg bg-surface-alt p-3">
            <p className="text-xs tracking-wide text-ink-muted uppercase">Notes</p>
            <p className="text-sm whitespace-pre-line">{rx.notes}</p>
          </div>
        ) : null}

        <div className="mt-12 flex justify-end">
          <p className="min-w-48 border-t border-ink pt-1 text-center text-xs text-ink-muted">{doctor.name}</p>
        </div>
      </Card>
    </div>
  );
}
