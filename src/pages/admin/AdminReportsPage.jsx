import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Card, DataTable, SectionHeader, TextField } from '../../components/ui';
import { LineChart } from '../../components/charts';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getIncomeReport, addReportIncome } from '../../services/billingApi';
import { listAccessLogs } from '../../services/adminApi';
import assetService from '../../services/assetService';
import expenseService from '../../services/expenseService';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage, FormCard, TotalCard, Wide } from './adminParts';

async function loadReports() {
  const [income, logs, expenseData, assetData] = await Promise.all([
    getIncomeReport(),
    listAccessLogs(),
    expenseService.list({ limit: 1 }),
    assetService.list({ limit: 1 }),
  ]);
  return { income, logs, expenseData, assetData };
}

export default function AdminReportsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(loadReports);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ label: '', amount: '' });

  const onSave = async () => {
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await addReportIncome(form);
      toast.success('Income entry added');
      setForm({ label: '', amount: '' });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const months = data?.income.months || [];
  const chartData = months.map(m => ({ label: m.month, value: m.income }));
  const latest = months[months.length - 1];

  return (
    <AdminPage
      title="Reports"
      subtitle="Income, logs & clinic totals"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add income'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      {data ? (
        <>
          {showForm ? (
            <FormCard title="Add income entry" onSubmit={onSave}>
              <TextField label="Label" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} placeholder="e.g. Package sale" />
              <TextField label="Amount (₹)" type="number" min="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <Wide>
                <Button type="submit" title="Save entry" loading={saving} />
              </Wide>
            </FormCard>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-3">
            <TotalCard label="Income this month" value={rupees(latest?.income)}>
              <p className="mt-2 text-xs text-ink-muted">{data.income.note}</p>
            </TotalCard>
            <Card className="lg:col-span-2">
              <h2 className="mb-2 text-base font-semibold">Income by month</h2>
              <LineChart data={chartData} height={180} formatValue={v => `₹${Math.round(v / 1000)}k`} />
            </Card>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="mb-2 text-base font-semibold">This month snapshot</h2>
              <p className="text-sm">Expenses MTD · {rupees(data.expenseData.stats.monthTotal)}</p>
              <p className="mt-1 text-sm">
                Assets · {data.assetData.stats.total} · Maintenance due this week · {data.assetData.stats.maintenanceDueThisWeek}
              </p>
              <div className="mt-3 flex gap-2">
                <Button title="Expenses" size="sm" variant="soft" to={paths.admin.expenses} />
                <Button title="Assets" size="sm" variant="soft" to={paths.admin.assets} />
              </div>
            </Card>
            <Card>
              <h2 className="mb-2 text-base font-semibold">This month: income breakdown</h2>
              <p className="text-sm">Payments collected · {rupees(latest?.payments)}</p>
              <p className="mt-1 text-sm">Refunds · −{rupees(latest?.refunds)}</p>
              <p className="mt-1 text-sm">Other income · {rupees(latest?.otherIncome)}</p>
              <p className="mt-1 text-sm">Expenses · {rupees(latest?.expenses)}</p>
              <p className="mt-2 text-sm font-semibold">Net · {rupees((latest?.income || 0) - (latest?.expenses || 0))}</p>
            </Card>
          </div>

          <SectionHeader className="mt-6" title="Recent access logs" />
          <DataTable
            rows={data.logs.slice(0, 8)}
            empty="No access logs yet."
            columns={[
              { key: 'type', label: 'Type', className: 'font-semibold text-primary' },
              { key: 'label', label: 'Record' },
              { key: 'by', label: 'By' },
              { key: 'at', label: 'When', render: l => formatWhen(l.at) },
            ]}
          />
        </>
      ) : null}
    </AdminPage>
  );
}
