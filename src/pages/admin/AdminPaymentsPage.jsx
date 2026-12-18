import { useState } from 'react';
import { Banknote, QrCode, Plus, X } from 'lucide-react';
import { Button, Card, DataTable, EmptyState, SectionHeader, Select, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listTodayPayments, recordPayment } from '../../services/billingApi';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage, FormCard, TotalCard, Wide } from './adminParts';

const MODE_OPTIONS = [
  { label: 'UPI', value: 'UPI' },
  { label: 'Cash', value: 'Cash' },
];
const EMPTY = { patientName: '', amount: '', mode: 'UPI', ref: '', note: '' };
const LINKS = [
  { label: 'Pending dues', to: paths.admin.dues },
  { label: 'Refunds', to: paths.admin.refunds },
  { label: 'Cash closing', to: paths.admin.cashClose },
];

export default function AdminPaymentsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(listTodayPayments);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const totals = data?.totals || { upi: 0, cash: 0, total: 0 };
  const payments = data?.payments || [];
  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await recordPayment(form);
      toast.success('Payment recorded');
      setForm(EMPTY);
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage
      title="Payments"
      subtitle="Today’s collection · detailed records"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add payment'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card className="bg-info-light">
          <QrCode className="size-5 text-info" />
          <p className="mt-2 text-sm text-ink-secondary">UPI today</p>
          <p className="text-2xl font-bold">{rupees(totals.upi)}</p>
        </Card>
        <Card className="bg-success-light">
          <Banknote className="size-5 text-success" />
          <p className="mt-2 text-sm text-ink-secondary">Cash today</p>
          <p className="text-2xl font-bold">{rupees(totals.cash)}</p>
        </Card>
        <TotalCard label="Total collected today" value={rupees(totals.total)} />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {LINKS.map(item => (
          <Button key={item.to} title={item.label} variant="soft" size="sm" to={item.to} />
        ))}
      </div>

      {showForm ? (
        <FormCard title="Record payment" onSubmit={onSave}>
          <TextField label="Patient name" value={form.patientName} onChange={setField('patientName')} placeholder="Name" />
          <TextField label="Amount (₹)" type="number" min="0" value={form.amount} onChange={setField('amount')} placeholder="0" />
          <Select label="Mode" placeholder={null} options={MODE_OPTIONS} value={form.mode} onChange={setField('mode')} />
          <TextField label="Reference" value={form.ref} onChange={setField('ref')} placeholder="APT / INV" />
          <Wide>
            <TextField label="Note" value={form.note} onChange={setField('note')} placeholder="Optional" />
          </Wide>
          <Wide>
            <Button type="submit" title="Save payment" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="Today’s entries" />
      {payments.length ? (
        <DataTable
          rows={payments}
          columns={[
            { key: 'billNo', label: 'Bill no.', sortable: true, className: 'font-semibold text-primary' },
            { key: 'patientName', label: 'Patient', sortable: true, className: 'font-medium' },
            { key: 'mode', label: 'Mode', sortable: true },
            { key: 'ref', label: 'Reference', render: p => p.ref || p.upiMobile || '—' },
            { key: 'collectedBy', label: 'By', render: p => p.collectedBy || '—' },
            { key: 'collectedAt', label: 'Collected', sortable: true, render: p => formatWhen(p.collectedAt) },
            { key: 'note', label: 'Note', render: p => p.note || '—', className: 'text-ink-secondary' },
            { key: 'amount', label: 'Amount', align: 'right', sortable: true, sortValue: p => Number(p.amount), render: p => <span className="font-semibold">{rupees(p.amount)}</span> },
          ]}
        />
      ) : (
        <EmptyState title="No payments yet" message="Record the first collection for today." />
      )}
    </AdminPage>
  );
}
