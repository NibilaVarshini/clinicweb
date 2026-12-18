import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, DataTable, EmptyState, SectionHeader, Select, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import useConfirm from '../../hooks/useConfirm';
import { listDues, createDue } from '../../services/billingApi';
import { cancelCharge } from '../../services/patientChargeService';
import patientService from '../../services/patientService';
import { formatDate } from '../../utils/date';
import { rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage, FormCard, TotalCard, Wide } from './adminParts';

const EMPTY = { patientId: '', treatment: '', amount: '', note: '' };

/** Collect a due at the front-desk payment page, as a treatment payment. */
const collectUrl = due => `${paths.paymentCollect}?${new URLSearchParams({ patientId: due.patientId, visitType: 'treatment', chargeId: due.id })}`;

async function loadDues() {
  const [dues, patients] = await Promise.all([listDues(), patientService.list().catch(() => [])]);
  return { dues, patients };
}

/** Pending payment requests (dues): raised here, by doctors, or at the front desk. */
export default function AdminDuesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload } = useAsync(loadDues, [], { refetchOnFocus: true });
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const dues = data?.dues || [];
  const patientOptions = (data?.patients || []).map(p => ({ label: `${p.name} · ${p.patientCode || p.phone || ''}`, value: String(p.id) }));
  const total = dues.reduce((s, d) => s + Number(d.amount || 0), 0);
  const patientCount = new Set(dues.map(d => d.patientId)).size;
  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    if (!form.patientId) {
      toast.error('Choose the patient');
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await createDue(form);
      toast.success('Due recorded');
      setForm(EMPTY);
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const onCancel = async due => {
    const ok = await confirm({
      title: 'Cancel this due?',
      message: `${due.patientName} · ${rupees(due.amount)} will no longer be collected.`,
      confirmText: 'Cancel due',
      destructive: true,
    });
    if (!ok) return;
    try {
      await cancelCharge(due.id);
      toast.success('Due cancelled');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not cancel');
    }
  };

  return (
    <AdminPage
      title="Pending dues"
      subtitle={`${dues.length} pending · ${patientCount} patient${patientCount === 1 ? '' : 's'}`}
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add due'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      <TotalCard className="mb-5 max-w-sm" label="Outstanding total" value={rupees(total)} tone="danger" />

      {showForm ? (
        <FormCard title="Add due" onSubmit={onSave}>
          <Wide>
            <Select label="Patient" required options={patientOptions} value={form.patientId} onChange={setField('patientId')} placeholder="Choose patient" />
          </Wide>
          <TextField label="For" value={form.treatment} onChange={setField('treatment')} placeholder="e.g. Knee rehab — 6 sessions" />
          <TextField label="Amount (₹)" required type="number" min="0" value={form.amount} onChange={setField('amount')} />
          <Wide>
            <TextField label="Note" value={form.note} onChange={setField('note')} placeholder="Optional" />
          </Wide>
          <Wide>
            <Button type="submit" title="Save due" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="Outstanding" />
      {dues.length ? (
        <DataTable
          rows={dues}
          columns={[
            {
              key: 'patientName',
              label: 'Patient',
              sortable: true,
              render: d => (
                <>
                  <p className="font-medium">{d.patientName}</p>
                  <p className="text-xs text-ink-muted">{d.patientCode || '—'}</p>
                </>
              ),
            },
            {
              key: 'treatment',
              label: 'For',
              render: d => (
                <>
                  <p>{d.treatment}</p>
                  {d.note ? <p className="text-xs text-ink-muted">{d.note}</p> : null}
                </>
              ),
            },
            { key: 'doctorName', label: 'Doctor', render: d => d.doctorName || '—' },
            { key: 'raisedOn', label: 'Raised on', sortable: true, render: d => formatDate(d.raisedOn) },
            { key: 'amount', label: 'Amount', align: 'right', sortable: true, sortValue: d => Number(d.amount), render: d => <span className="font-semibold text-danger">{rupees(d.amount)}</span> },
            {
              key: 'action',
              label: '',
              align: 'right',
              render: d => (
                <div className="flex justify-end gap-2">
                  <Button title="Collect" size="sm" variant="soft" to={collectUrl(d)} />
                  <Button title="Cancel" size="sm" variant="ghost" onClick={() => onCancel(d)} />
                </div>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState title="No dues" message="All patients are cleared." />
      )}
    </AdminPage>
  );
}
