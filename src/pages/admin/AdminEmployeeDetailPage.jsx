import { useState } from 'react';
import { UserCheck, UserX } from 'lucide-react';
import { Button, Card, InfoRow, StatusBadge } from '../../components/ui';
import useDetail from '../../hooks/useDetail';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import { getEmployee, updateEmployee } from '../../services/adminApi';
import { rupees } from '../../utils/format';
import { formatDate } from '../../utils/date';
import paths from '../../routes/paths';
import { AdminPage } from './adminParts';

export default function AdminEmployeeDetailPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const { data, loading, error, reload, setData, id } = useDetail(getEmployee);
  const [saving, setSaving] = useState(false);
  const intern = data?.category === 'Intern';
  const active = data?.status === 'Active';

  const toggleStatus = async () => {
    const next = active ? 'Inactive' : 'Active';
    const ok = await confirm({
      title: active ? 'Mark as inactive?' : 'Mark as active?',
      message: active ? `${data.name} will no longer count as active staff.` : `${data.name} will count as active staff again.`,
      confirmText: active ? 'Mark inactive' : 'Mark active',
      destructive: active,
    });
    if (!ok) return;
    setSaving(true);
    try {
      setData(await updateEmployee(id, { status: next }));
      toast.success(`Marked ${next.toLowerCase()}`);
    } catch (e) {
      toast.error(e.message || 'Could not update the employee');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage
      title={data?.name || 'Employee'}
      subtitle={data?.roleLabel}
      back={paths.admin.employees}
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        data ? (
          <Button
            icon={active ? UserX : UserCheck}
            variant={active ? 'danger-soft' : 'soft'}
            title={active ? 'Mark inactive' : 'Mark active'}
            loading={saving}
            onClick={toggleStatus}
          />
        ) : null
      }>
      {data ? (
        <>
          <Card className="mb-5 flex items-center justify-between bg-primary-light">
            <span className="text-lg font-semibold text-primary-dark">{data.category}</span>
            {active ? (
              <StatusBadge label="Active" color="#22A06B" bg="#E3F6EC" />
            ) : (
              <StatusBadge label="Inactive" color="#4A5B70" bg="#F1F5F8" />
            )}
          </Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="mb-1 text-base font-semibold">Personal</h2>
              <InfoRow label="Date of birth" value={data.dob ? formatDate(data.dob) : ''} />
              <InfoRow label="Gender" value={data.gender} />
              <InfoRow label="Contact" value={data.contact} last />
            </Card>
            <Card>
              <h2 className="mb-1 text-base font-semibold">Work &amp; pay</h2>
              <InfoRow label="Category" value={data.category} />
              <InfoRow label="Role" value={data.roleLabel} />
              <InfoRow label="Shift" value={data.shift} />
              <InfoRow label="Joined on" value={data.joinedOn ? formatDate(data.joinedOn) : ''} />
              <InfoRow label={intern ? 'Stipend' : 'Salary'} value={rupees(intern ? data.stipend : data.salary)} last />
            </Card>
          </div>
        </>
      ) : null}
    </AdminPage>
  );
}
