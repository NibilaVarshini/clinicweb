import { useState } from 'react';
import { Wrench, X } from 'lucide-react';
import { Button, Card, DataTable, InfoRow, SectionHeader, TextField } from '../../components/ui';
import useDetail from '../../hooks/useDetail';
import useToast from '../../hooks/useToast';
import assetService from '../../services/assetService';
import { rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage, FormCard, Wide } from './adminParts';

export default function AdminAssetDetailPage() {
  const toast = useToast();
  const { data, loading, error, reload, id: assetId } = useDetail(id => assetService.get(id));
  const [showRepair, setShowRepair] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ cost: '', vendor: '', note: '' });
  const setField = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const onRepair = async () => {
    if (!form.cost || Number(form.cost) <= 0) {
      toast.error('Enter repair cost');
      return;
    }
    setSaving(true);
    try {
      await assetService.addRepair(assetId, form);
      toast.success('Repair logged · expense created');
      setForm({ cost: '', vendor: '', note: '' });
      setShowRepair(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save repair');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage
      title={data?.name || 'Asset'}
      subtitle={data?.category}
      back={paths.admin.assets}
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        data ? (
          <Button icon={showRepair ? X : Wrench} title={showRepair ? 'Close' : 'Add repair'} variant={showRepair ? 'outline' : 'soft'} onClick={() => setShowRepair(v => !v)} />
        ) : null
      }>
      {data ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Card className="self-start">
            <InfoRow label="Status" value={data.status} />
            <InfoRow label="Quantity" value={String(data.quantity)} />
            <InfoRow label="Location" value={data.location} />
            <InfoRow label="Purchase date" value={data.purchaseDate} />
            <InfoRow label="Cost" value={rupees(data.cost)} />
            <InfoRow label="Warranty until" value={data.warrantyDate} />
            <InfoRow label="Maintenance every" value={`${data.maintenanceIntervalDays} days`} />
            <InfoRow
              label="Next maintenance"
              value={data.daysToMaintenance != null ? `${data.nextMaintenance} (${data.daysToMaintenance}d)` : data.nextMaintenance}
            />
            <InfoRow label="Equipment link" value={data.linkedEquipmentId || '—'} last />
          </Card>

          <div>
            {showRepair ? (
              <FormCard title="Log repair" onSubmit={onRepair}>
                <TextField label="Cost (₹)" required type="number" min="0" value={form.cost} onChange={setField('cost')} />
                <TextField label="Vendor" value={form.vendor} onChange={setField('vendor')} />
                <Wide>
                  <TextField label="Note" multiline value={form.note} onChange={setField('note')} />
                </Wide>
                <Wide>
                  <Button type="submit" title="Save repair + expense" loading={saving} />
                </Wide>
              </FormCard>
            ) : null}

            <SectionHeader title="Repair log" />
            <DataTable
              rows={data.repairs || []}
              empty="No repairs yet"
              columns={[
                { key: 'date', label: 'Date' },
                { key: 'vendor', label: 'Vendor' },
                { key: 'note', label: 'Note', render: r => r.note || '—', className: 'text-ink-secondary' },
                { key: 'cost', label: 'Cost', align: 'right', render: r => <span className="font-semibold">{rupees(r.cost)}</span> },
              ]}
            />

            <SectionHeader className="mt-6" title="Linked expenses" />
            <DataTable
              rows={data.linkedExpenses || []}
              empty="No linked expenses"
              columns={[
                { key: 'title', label: 'Expense', className: 'font-medium' },
                { key: 'date', label: 'Date' },
                { key: 'paymentMode', label: 'Mode' },
                { key: 'amount', label: 'Amount', align: 'right', render: e => rupees(e.amount) },
              ]}
            />
          </div>
        </div>
      ) : null}
    </AdminPage>
  );
}
