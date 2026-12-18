import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Package, Plus, Wrench, X } from 'lucide-react';
import { Button, DataTable, DateInput, EmptyState, SearchBar, SectionHeader, Select, StatCard, StatGrid, StatusBadge, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import assetService from '../../services/assetService';
import { rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage, FormCard, Wide } from './adminParts';

const CATEGORIES = ['Fans', 'Beds', 'AC', 'Inverter', 'Tables', 'Chairs', 'Machines'].map(c => ({ label: c, value: c }));
const EMPTY = { name: '', category: 'Fans', quantity: '1', location: '', cost: '', warrantyDate: '' };

export default function AdminAssetsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => assetService.list());
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const assets = useMemo(() => {
    const list = data?.assets || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(a => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.location.toLowerCase().includes(q));
  }, [data, query]);

  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    if (!form.name.trim()) {
      toast.error('Enter asset name');
      return;
    }
    setSaving(true);
    try {
      await assetService.create(form);
      toast.success('Asset added');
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

  return (
    <AdminPage
      title="Assets"
      subtitle="Inventory · maintenance · repairs"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add asset'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      {stats ? (
        <StatGrid className="mb-6">
          <StatCard icon={Package} label="Total assets" value={stats.total} />
          <StatCard icon={Wrench} label="Active" value={stats.active} color="#22A06B" tint="#E3F6EC" />
          <StatCard icon={AlertTriangle} label="Needs repair" value={stats.needsRepair} color="#E5484D" tint="#FDECEC" />
          <StatCard icon={AlertTriangle} label="Due this week" value={stats.maintenanceDueThisWeek} color="#E8A317" tint="#FDF4DF" />
        </StatGrid>
      ) : null}

      {showForm ? (
        <FormCard title="Add asset" onSubmit={onSave}>
          <TextField label="Name" required value={form.name} onChange={setField('name')} />
          <Select label="Category" placeholder={null} options={CATEGORIES} value={form.category} onChange={setField('category')} />
          <TextField label="Quantity" type="number" min="1" value={form.quantity} onChange={setField('quantity')} />
          <TextField label="Location" value={form.location} onChange={setField('location')} />
          <TextField label="Cost (₹)" type="number" min="0" value={form.cost} onChange={setField('cost')} />
          <DateInput label="Warranty date" value={form.warrantyDate} onChange={setField('warrantyDate')} />
          <Wide>
            <Button type="submit" title="Save asset" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="All assets" />
      <SearchBar className="mb-3 max-w-md" value={query} onChange={setQuery} placeholder="Search name, category, location" />
      {assets.length ? (
        <DataTable
          rows={assets}
          pageSize={20}
          onRowClick={a => navigate(paths.admin.asset(a.id))}
          columns={[
            {
              key: 'name',
              label: 'Asset',
              sortable: true,
              render: a => (
                <span className="inline-flex items-center gap-2 font-medium">
                  {a.name}
                  {a.maintenanceDueSoon ? <StatusBadge label="Due soon" color="#E8A317" bg="#FDF4DF" /> : null}
                </span>
              ),
            },
            { key: 'category', label: 'Category', sortable: true },
            { key: 'quantity', label: 'Qty', align: 'right', sortable: true },
            { key: 'location', label: 'Location', sortable: true },
            {
              key: 'nextMaintenance',
              label: 'Next maintenance',
              sortable: true,
              render: a => `${a.nextMaintenance || '—'}${a.daysToMaintenance != null ? ` (${a.daysToMaintenance}d)` : ''}`,
            },
            { key: 'status', label: 'Status', sortable: true, className: 'capitalize' },
            { key: 'cost', label: 'Cost', align: 'right', sortable: true, sortValue: a => Number(a.cost || 0), render: a => rupees(a.cost) },
          ]}
        />
      ) : (
        <EmptyState title="No assets match" />
      )}
    </AdminPage>
  );
}
