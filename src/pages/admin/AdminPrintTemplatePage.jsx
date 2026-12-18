import { useState } from 'react';
import { Button, Card, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getPrintTemplate, savePrintTemplate } from '../../services/billingApi';
import paths from '../../routes/paths';
import { AdminPage, FormCard, Wide } from './adminParts';

export default function AdminPrintTemplatePage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(getPrintTemplate);
  // The form starts from each newly loaded template (mobile: useEffect copy).
  const [edits, setEdits] = useState({ source: null, values: null });
  const form = edits.source === data ? edits.values : data ? { ...data, gstPercent: String(Math.round(data.gstRate * 10000) / 100) } : null;
  const [saving, setSaving] = useState(false);

  const setField = key => e => setEdits({ source: data, values: { ...form, [key]: e.target.value } });

  const onSave = async () => {
    setSaving(true);
    try {
      const gstPercent = Number(form.gstPercent);
      if (Number.isNaN(gstPercent) || gstPercent < 0 || gstPercent > 50) {
        toast.error('GST rate must be between 0 and 50%');
        return;
      }
      const { gstPercent: _percent, ...rest } = form;
      await savePrintTemplate({ ...rest, gstRate: gstPercent / 100 });
      toast.success('Template saved');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage title="Print template" subtitle="Shared clinic header" back={paths.admin.printouts} ready={!!form} loading={loading} error={error} onRetry={reload}>
      {form ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="mb-2 text-sm font-semibold text-ink-secondary">Preview</p>
            <Card className="border-t-4 border-t-primary text-center">
              <p className="text-xl font-bold text-primary-dark">{form.clinicName}</p>
              <p className="text-sm text-ink-secondary italic">{form.tagline}</p>
              <p className="mt-2 text-xs text-ink-secondary">{form.address}</p>
              <p className="text-xs text-ink-secondary">
                {form.phone} · {form.email}
              </p>
              <p className="text-xs text-ink-secondary">
                Reg {form.registration} · GSTIN {form.gstin}
              </p>
              {form.footerNote ? <p className="mt-3 border-t border-border pt-2 text-xs text-ink-muted">{form.footerNote}</p> : null}
            </Card>
          </div>
          <FormCard onSubmit={onSave} className="mb-0">
            <TextField label="Clinic name" value={form.clinicName || ''} onChange={setField('clinicName')} />
            <TextField label="Tagline" value={form.tagline || ''} onChange={setField('tagline')} />
            <Wide>
              <TextField label="Address" multiline value={form.address || ''} onChange={setField('address')} />
            </Wide>
            <TextField label="Phone" value={form.phone || ''} onChange={setField('phone')} />
            <TextField label="Email" type="email" value={form.email || ''} onChange={setField('email')} />
            <TextField label="Registration" value={form.registration || ''} onChange={setField('registration')} />
            <TextField label="GSTIN" value={form.gstin || ''} onChange={setField('gstin')} />
            <TextField label="GST rate (%)" type="number" min="0" max="50" step="0.01" value={form.gstPercent} onChange={setField('gstPercent')} hint="Applied to front-desk bills" />
            <TextField
              label="Registration fee (₹)"
              type="number"
              min="0"
              value={String(form.registrationFee ?? '')}
              onChange={setField('registrationFee')}
              hint="Charged for a new patient"
            />
            <Wide>
              <TextField label="Footer note" multiline value={form.footerNote || ''} onChange={setField('footerNote')} />
            </Wide>
            <Wide>
              <Button type="submit" title="Save template" loading={saving} />
            </Wide>
          </FormCard>
        </div>
      ) : null}
    </AdminPage>
  );
}
