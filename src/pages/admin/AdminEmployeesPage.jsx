import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IdCard, Plus, X } from 'lucide-react';
import { Button, DataTable, DateInput, EmptyState, SearchBar, SectionHeader, Select, StatCard, StatGrid, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listEmployees, createEmployee } from '../../services/adminApi';
import { rupees } from '../../utils/format';
import { todayISO } from '../../utils/date';
import paths from '../../routes/paths';
import { AdminPage, FormCard, Wide } from './adminParts';

const CATEGORIES = ['Employee', 'Intern', 'Temp'].map(v => ({ label: v, value: v }));
const SHIFTS = ['Morning', 'Evening', 'Night'].map(v => ({ label: v, value: v }));
const GENDERS = ['Male', 'Female', 'Other'].map(v => ({ label: v, value: v }));
const EMPTY = { name: '', contact: '', category: 'Employee', roleLabel: '', shift: 'Morning', salary: '', dob: '', gender: '', joinedOn: '' };

export default function AdminEmployeesPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listEmployees);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const employees = useMemo(() => {
    const list = data?.employees || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      e => e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.roleLabel.toLowerCase().includes(q) || String(e.contact).includes(q),
    );
  }, [data, query]);

  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    if (!form.name.trim()) {
      toast.error('Enter employee name');
      return;
    }
    setSaving(true);
    try {
      await createEmployee(form);
      toast.success('Employee added');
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
      title="Employee details"
      subtitle="Staff · interns · temp"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add employee'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      {stats ? (
        <StatGrid className="mb-6">
          <StatCard icon={IdCard} label="Total staff" value={stats.total} />
          <StatCard icon={IdCard} label="Employees" value={stats.employee} color="#22A06B" tint="#E3F6EC" />
          <StatCard icon={IdCard} label="Interns" value={stats.intern} color="#2F80ED" tint="#E6F0FD" />
          <StatCard icon={IdCard} label="Temp" value={stats.temp} color="#E8A317" tint="#FDF4DF" />
        </StatGrid>
      ) : null}

      {showForm ? (
        <FormCard title="Add employee" onSubmit={onSave}>
          <TextField label="Name" required value={form.name} onChange={setField('name')} />
          <TextField label="Contact" type="tel" value={form.contact} onChange={setField('contact')} />
          <TextField label="Role / title" value={form.roleLabel} onChange={setField('roleLabel')} />
          <Select label="Category" placeholder={null} options={CATEGORIES} value={form.category} onChange={setField('category')} />
          <Select label="Shift" placeholder={null} options={SHIFTS} value={form.shift} onChange={setField('shift')} />
          <TextField label={form.category === 'Intern' ? 'Stipend (₹)' : 'Salary (₹)'} type="number" min="0" value={form.salary} onChange={setField('salary')} />
          <DateInput label="DOB" value={form.dob} onChange={setField('dob')} />
          <Select label="Gender" options={GENDERS} value={form.gender} onChange={setField('gender')} />
          <DateInput label="Joined on" hint="Defaults to today" maxDate={todayISO()} value={form.joinedOn} onChange={setField('joinedOn')} />
          <Wide>
            <Button type="submit" title="Save employee" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="All employees" />
      <SearchBar className="mb-3 max-w-md" value={query} onChange={setQuery} placeholder="Search name, role, phone" />
      {employees.length ? (
        <DataTable
          rows={employees}
          pageSize={20}
          onRowClick={e => navigate(paths.admin.employee(e.id))}
          columns={[
            { key: 'name', label: 'Name', sortable: true, className: 'font-medium' },
            { key: 'roleLabel', label: 'Role', sortable: true },
            { key: 'category', label: 'Category', sortable: true },
            { key: 'shift', label: 'Shift', sortable: true },
            { key: 'contact', label: 'Contact' },
            {
              key: 'pay',
              label: 'Pay',
              align: 'right',
              sortable: true,
              sortValue: e => Number((e.category === 'Intern' ? e.stipend : e.salary) || 0),
              render: e => (e.category === 'Intern' ? `Stipend ${rupees(e.stipend)}` : `Salary ${rupees(e.salary)}`),
            },
            {
              key: 'status',
              label: 'Status',
              sortable: true,
              render: e => <span className={e.status === 'Active' ? 'text-success' : 'text-ink-muted'}>{e.status}</span>,
            },
          ]}
        />
      ) : (
        <EmptyState title="No employees match" />
      )}
    </AdminPage>
  );
}
