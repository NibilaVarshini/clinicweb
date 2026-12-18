import { useMemo, useState } from 'react';
import { Copy, HeartPulse, Plus, X } from 'lucide-react';
import { Button, DataTable, DateInput, EmptyState, Modal, SearchBar, SectionHeader, StatusBadge, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import nurseService from '../../services/nurseService';
import { copyText } from '../../services/printService';
import { formatDate } from '../../utils/date';
import { AdminPage, FormCard, Wide } from './adminParts';

const EMPTY_FORM = { name: '', email: '', phone: '', shift: '', joinedOn: '' };

/** First problem with the add-nurse form, or '' (the server validates again). */
function nurseFormError(form) {
  if (!form.name.trim()) return 'Enter the nurse’s name';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Enter a valid email';
  if (!form.phone.trim()) return 'Enter the phone number';
  if (form.joinedOn.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(form.joinedOn.trim())) return 'Joined on must be YYYY-MM-DD';
  return '';
}

/** Admin: nurse login accounts (GET /nurses, POST /admin/nurses, PATCH /nurses/:id/status). */
export default function AdminNursesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload } = useAsync(() => nurseService.list(), []);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  // The new account's one-time credentials (mobile: Alert after saving).
  const [created, setCreated] = useState(null);

  const nurses = useMemo(() => {
    const list = data || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(n => n.name.toLowerCase().includes(q) || n.email.toLowerCase().includes(q) || n.phone.includes(q));
  }, [data, query]);

  const setField = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    const problem = nurseFormError(form);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      const nurse = await nurseService.register(form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      reload();
      // The server returns the temporary password only once.
      setCreated(nurse);
    } catch (e) {
      toast.error(e.message || 'Could not add the nurse');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async nurse => {
    if (busyId) return;
    const ok = await confirm({
      title: nurse.active ? 'Deactivate nurse?' : 'Activate nurse?',
      message: nurse.active ? `${nurse.name} will no longer be able to log in.` : `${nurse.name} will be able to log in again.`,
      confirmText: nurse.active ? 'Deactivate' : 'Activate',
      destructive: nurse.active,
    });
    if (!ok) return;
    setBusyId(nurse.id);
    try {
      await nurseService.setActive(nurse.id, !nurse.active);
      toast.success(nurse.active ? 'Nurse deactivated' : 'Nurse activated');
      reload();
    } catch (e) {
      toast.error(e.message || 'Could not update the nurse');
    } finally {
      setBusyId(null);
    }
  };

  const copyCredentials = async () => {
    const ok = await copyText(`Login email: ${created.email}\nTemporary password: ${created.temporaryPassword}`);
    if (ok) toast.success('Login details copied');
    else toast.error('Could not copy. Select and copy the text instead.');
  };

  return (
    <AdminPage
      title="Nurses"
      subtitle="Record vitals after check-in"
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        <Button icon={showForm ? X : Plus} title={showForm ? 'Close' : 'Add nurse'} variant={showForm ? 'outline' : 'filled'} onClick={() => setShowForm(v => !v)} />
      }>
      {showForm ? (
        <FormCard title="Add nurse" onSubmit={onSave}>
          <TextField label="Full name" required value={form.name} onChange={setField('name')} />
          <TextField label="Email" required type="email" autoComplete="off" value={form.email} onChange={setField('email')} />
          <TextField label="Phone" required type="tel" value={form.phone} onChange={setField('phone')} />
          <TextField label="Shift" value={form.shift} onChange={setField('shift')} placeholder="e.g. Morning (8 AM – 2 PM)" />
          <DateInput label="Joined on" hint="Defaults to today" value={form.joinedOn} onChange={setField('joinedOn')} />
          <Wide>
            <p className="text-xs text-ink-muted">A temporary password is generated and shown once after saving.</p>
          </Wide>
          <Wide>
            <Button type="submit" title="Save nurse" loading={saving} />
          </Wide>
        </FormCard>
      ) : null}

      <SectionHeader title="All nurses" />
      <SearchBar className="mb-3 max-w-md" value={query} onChange={setQuery} placeholder="Search name, email, phone" />
      {nurses.length ? (
        <DataTable
          rows={nurses}
          pageSize={20}
          columns={[
            {
              key: 'name',
              label: 'Nurse',
              sortable: true,
              render: n => (
                <span className="inline-flex items-center gap-2 font-medium">
                  <HeartPulse className="size-4 text-primary" /> {n.name}
                </span>
              ),
            },
            { key: 'phone', label: 'Phone' },
            { key: 'email', label: 'Email' },
            { key: 'shift', label: 'Shift', render: n => n.shift || '—' },
            { key: 'joinedOn', label: 'Joined', sortable: true, render: n => (n.joinedOn ? formatDate(n.joinedOn) : '—') },
            {
              key: 'active',
              label: 'Status',
              sortable: true,
              sortValue: n => (n.active ? 1 : 0),
              render: n => (n.active ? <StatusBadge label="Active" color="#22A06B" bg="#E3F6EC" /> : <StatusBadge label="Inactive" color="#E5484D" bg="#FDECEC" />),
            },
            {
              key: 'action',
              label: '',
              align: 'right',
              render: n => (
                <Button
                  size="sm"
                  variant={n.active ? 'danger-soft' : 'soft'}
                  title={n.active ? 'Deactivate' : 'Activate'}
                  loading={busyId === n.id}
                  disabled={!!busyId && busyId !== n.id}
                  onClick={() => toggleActive(n)}
                />
              ),
            },
          ]}
        />
      ) : (
        <EmptyState title={query ? 'No nurses match' : 'No nurses yet'} message={query ? undefined : 'Use “Add nurse” to create a nurse account.'} />
      )}

      <Modal
        open={!!created}
        onClose={() => setCreated(null)}
        size="sm"
        title={`${created?.name || 'Nurse'} added`}
        footer={
          <>
            {created?.temporaryPassword ? <Button variant="outline" icon={Copy} title="Copy" onClick={copyCredentials} /> : null}
            <Button title="OK" onClick={() => setCreated(null)} />
          </>
        }>
        {created?.temporaryPassword ? (
          <div className="flex flex-col gap-2 text-sm">
            <p>
              Login email: <span className="font-semibold select-all">{created.email}</span>
            </p>
            <p>
              Temporary password: <span className="rounded bg-surface-alt px-1.5 py-0.5 font-mono font-semibold select-all">{created.temporaryPassword}</span>
            </p>
            <p className="text-ink-secondary">{created.temporaryPasswordNote || 'Share it securely. The nurse must change it at first login.'}</p>
          </div>
        ) : (
          <p className="text-sm">The nurse account was created.</p>
        )}
      </Modal>
    </AdminPage>
  );
}
