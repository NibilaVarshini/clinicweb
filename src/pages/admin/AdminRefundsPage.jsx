import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, DataTable, EmptyState, SectionHeader, Select, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listRefunds, recordRefund } from '../../services/billingApi';
import { listPayments, modeLabel } from '../../services/receptionistPaymentService';
import { formatWhen, rupees } from '../../utils/format';
import { AdminPage, FormCard, Wide } from './adminParts';

const EMPTY = { paymentId: '', patientName: '', amount: '', reason: '' };

async function loadRefunds() {
  const [refunds, payments] = await Promise.all([listRefunds(), listPayments().catch(() => [])]);
  return { refunds, payments };
}

export default function AdminRefundsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(loadRefunds);
  const [showForm, setShowForm] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const refunds = data?.refunds || [];
  const payments = (data?.payments || []).filter(p => p.refundedTotal < p.total);
  const selected = payments.find(p => p.id === form.paymentId);
  const paymentOptions = payments.map(p => ({
    label: `${p.billNo} · ${p.patientName} · ${rupees(p.total)}${p.refundedTotal ? ` (refunded ${rupees(p.refundedTotal)})` : ''}`,
    value: p.id,
  }));
  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    if (!form.paymentId && !form.patientName.trim()) {
      toast.error('Choose the bill, or enter the patient name');
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid refund amount');
      return;
    }
    if (!form.reason.trim()) {
      toast.error('Reason is required');
      return;
    }
    setSaving(true);
    try {
      await recordRefund(form);
      toast.success('Refund recorded (never deleted)');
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
      title="Refunds"
      subtitle="Append-only · never deleted"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add refund'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      {showForm ? (
        <FormCard title="Record refund" onSubmit={onSave}>
          <Wide>
            <Select
              label="Against bill"
              options={paymentOptions}
              value={form.paymentId}
              onChange={setField('paymentId')}
              placeholder="No bill (enter the patient name)"
              hint={selected ? `At most ${rupees(selected.total - selected.refundedTotal)} can be refunded on this bill` : 'Recent bills; refunds on a bill cannot exceed what was collected'}
            />
          </Wide>
          {form.paymentId ? null : <TextField label="Patient name" value={form.patientName} onChange={setField('patientName')} />}
          <TextField label="Amount (₹)" required type="number" min="0" value={form.amount} onChange={setField('amount')} />
          <Wide>
            <TextField label="Reason" required multiline value={form.reason} onChange={setField('reason')} />
          </Wide>
          <Wide>
            <Button type="submit" title="Save refund" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="History" />
      {refunds.length ? (
        <DataTable
          rows={refunds}
          columns={[
            { key: 'recordedAt', label: 'When', sortable: true, render: r => formatWhen(r.recordedAt) },
            { key: 'patientName', label: 'Patient', sortable: true, className: 'font-medium' },
            { key: 'billNo', label: 'Bill', render: r => r.billNo || '—' },
            { key: 'reason', label: 'Reason', className: 'text-ink-secondary' },
            { key: 'mode', label: 'Mode', render: r => modeLabel(r.mode) },
            { key: 'recordedBy', label: 'Recorded by', render: r => r.recordedBy || '—' },
            { key: 'amount', label: 'Amount', align: 'right', sortable: true, sortValue: r => Number(r.amount), render: r => <span className="font-semibold">{rupees(r.amount)}</span> },
          ]}
        />
      ) : (
        <EmptyState title="No refunds" />
      )}
    </AdminPage>
  );
}
