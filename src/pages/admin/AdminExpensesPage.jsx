import { useState } from 'react';
import { Plus, Receipt, X } from 'lucide-react';
import { Button, DataTable, EmptyState, SectionHeader, Select, StatCard, StatGrid, StatusBadge, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import expenseService from '../../services/expenseService';
import { rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage, FormCard, Wide } from './adminParts';

const CATEGORIES = ['Electricity', 'Maintenance', 'Food', 'Stationery', 'Purchases', 'Infrastructure', 'Equipment'].map(c => ({ label: c, value: c }));
const MODES = [
  { label: 'UPI', value: 'UPI' },
  { label: 'Cash', value: 'Cash' },
];
const RECURRING = [
  { label: 'One-time', value: 'once' },
  { label: 'Recurring', value: 'recurring' },
];
const EMPTY = { title: '', amount: '', category: 'Purchases', recurring: 'once', paymentMode: 'UPI', note: '' };

export default function AdminExpensesPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => expenseService.list());
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    if (!form.title.trim()) {
      toast.error('Enter a title');
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await expenseService.create({ ...form, recurring: form.recurring === 'recurring' });
      toast.success('Expense saved');
      setForm(EMPTY);
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const stats = data?.stats;
  const expenses = data?.expenses || [];

  return (
    <AdminPage
      title="Expenses"
      subtitle="Recurring & one-time clinic costs"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add expense'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      {stats ? (
        <StatGrid className="mb-6">
          <StatCard icon={Receipt} label="This month" value={rupees(stats.monthTotal)} color="#E5484D" tint="#FDECEC" />
          <StatCard icon={Receipt} label="Entries" value={stats.total} />
          <StatCard icon={Receipt} label="Recurring" value={stats.recurring} color="#2F80ED" tint="#E6F0FD" />
          <StatCard icon={Receipt} label="One-time" value={stats.oneTime} color="#E8A317" tint="#FDF4DF" />
        </StatGrid>
      ) : null}

      {showForm ? (
        <FormCard title="New expense" onSubmit={onSave}>
          <TextField label="Title" required value={form.title} onChange={setField('title')} />
          <TextField label="Amount (₹)" required type="number" min="0" value={form.amount} onChange={setField('amount')} />
          <Select label="Category" placeholder={null} options={CATEGORIES} value={form.category} onChange={setField('category')} />
          <Select label="Type" placeholder={null} options={RECURRING} value={form.recurring} onChange={setField('recurring')} />
          <Select label="Payment mode" placeholder={null} options={MODES} value={form.paymentMode} onChange={setField('paymentMode')} />
          <TextField label="Note" value={form.note} onChange={setField('note')} />
          <Wide>
            <Button type="submit" title="Save expense" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="All expenses" actionLabel="Assets" actionTo={paths.admin.assets} />
      {expenses.length ? (
        <DataTable
          rows={expenses}
          pageSize={20}
          columns={[
            {
              key: 'title',
              label: 'Expense',
              sortable: true,
              render: e => (
                <>
                  <p className="font-medium">{e.title}</p>
                  {e.note ? <p className="text-xs text-ink-muted">{e.note}</p> : null}
                </>
              ),
            },
            { key: 'category', label: 'Category', sortable: true },
            { key: 'date', label: 'Date', sortable: true },
            { key: 'paymentMode', label: 'Mode' },
            {
              key: 'tags',
              label: 'Tags',
              render: e => (
                <div className="flex flex-wrap gap-1">
                  {e.recurring ? <StatusBadge label="Recurring" color="#2F80ED" bg="#E6F0FD" /> : <StatusBadge label="One-time" color="#E8A317" bg="#FDF4DF" />}
                  {e.assetId ? <StatusBadge label="Linked asset" color="#032B4A" bg="#DCE7F2" /> : null}
                  {e.billPhoto ? <StatusBadge label="Bill photo" color="#22A06B" bg="#E3F6EC" /> : null}
                </div>
              ),
            },
            { key: 'amount', label: 'Amount', align: 'right', sortable: true, sortValue: e => Number(e.amount || 0), render: e => <span className="font-semibold">{rupees(e.amount)}</span> },
          ]}
        />
      ) : (
        <EmptyState title="No expenses" message="Add the first clinic expense." />
      )}
    </AdminPage>
  );
}
