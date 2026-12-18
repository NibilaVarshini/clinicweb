import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, FileText, History, Plus, Receipt, X } from 'lucide-react';
import { Button, Card, Select, SectionHeader, TextField } from '../../components/ui';
import useToast from '../../hooks/useToast';
import useAsync from '../../hooks/useAsync';
import { createPrintJob, listPrintDocumentTypes } from '../../services/adminApi';
import paths from '../../routes/paths';
import { AdminPage, FormCard, Wide } from './adminParts';

function LinkCard({ icon: Icon, title, sub, onClick, tone = 'text-primary' }) {
  return (
    <Card onClick={onClick}>
      <div className="flex items-center gap-3">
        <Icon className={`size-5 ${tone}`} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-ink-secondary">{sub}</p>
        </div>
        <ChevronRight className="size-5 text-ink-muted" />
      </div>
    </Card>
  );
}

export default function AdminPrintoutsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { data: types, loading, error, reload } = useAsync(listPrintDocumentTypes);
  const [documentType, setDocumentType] = useState('prescription');
  const [entityLabel, setEntityLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(true);

  const typeOptions = (types || []).map(t => ({ label: t.label, value: t.id }));

  const onPrint = async (reprint = false) => {
    if (!entityLabel.trim()) {
      toast.error('Enter what was printed (patient or document)');
      return;
    }
    setSaving(true);
    try {
      const job = await createPrintJob({ documentType, entityLabel: entityLabel.trim(), reprint });
      toast.success(`${reprint ? 'Reprint' : 'Print'} logged · ${job.label}`);
      setEntityLabel('');
      navigate(paths.admin.printHistory);
    } catch (e) {
      toast.error(e.message || 'Could not log print');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage
      title="Printouts"
      subtitle="Clinic header template"
      ready={!!types}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'New printout'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <LinkCard icon={FileText} title="Clinic header template" sub="Name, address, GST, footer — one template for all docs" onClick={() => navigate(paths.admin.printTemplate)} />
        <LinkCard icon={History} tone="text-info" title="Print history" sub="Who printed what · reprints flagged" onClick={() => navigate(paths.admin.printHistory)} />
        <LinkCard icon={Receipt} title="Reception Bills" sub="Every front-desk bill copy and print is tracked here" onClick={() => navigate(paths.admin.bills)} />
      </div>

      {showForm ? (
        <>
          <SectionHeader title="Generate / reprint" />
          <FormCard onSubmit={() => onPrint(false)}>
            <Select label="Document type" placeholder={null} options={typeOptions} value={documentType} onChange={e => setDocumentType(e.target.value)} />
            <TextField label="Subject / entity" required value={entityLabel} onChange={e => setEntityLabel(e.target.value)} placeholder="Patient · document id" />
            <Wide>
              <p className="text-xs text-ink-muted">Each print or reprint is saved to the print history with your name and the time.</p>
            </Wide>
            <Wide>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" title="Log print" loading={saving} />
                <Button title="Log reprint" variant="soft" loading={saving} onClick={() => onPrint(true)} />
              </div>
            </Wide>
          </FormCard>
        </>
      ) : null}

      <SectionHeader title="Document types" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(types || []).map(t => (
          <Card key={t.id}>
            <p className="font-semibold">{t.label}</p>
            <p className="text-sm text-ink-secondary">{t.description}</p>
          </Card>
        ))}
      </div>
    </AdminPage>
  );
}
