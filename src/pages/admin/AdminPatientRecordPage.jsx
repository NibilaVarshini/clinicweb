import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Printer, IndianRupee } from 'lucide-react';
import { Button, Card, DataTable, InfoRow, SectionHeader } from '../../components/ui';
import useDetail from '../../hooks/useDetail';
import useToast from '../../hooks/useToast';
import { getPatientAdminRecord } from '../../services/adminApi';
import { formatWhen, rupees } from '../../utils/format';
import paths from '../../routes/paths';
import { AdminPage } from './adminParts';

export default function AdminPatientRecordPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useDetail(getPatientAdminRecord);

  return (
    <AdminPage
      title={data?.name || 'Patient record'}
      subtitle={data?.code}
      back={paths.admin.patients}
      ready={!!data}
      loading={loading}
      error={error}
      onRetry={reload}
      actions={
        data ? (
          <>
            <Button icon={IndianRupee} title="Go to payments" variant="soft" to={paths.admin.payments} />
            <Button
              icon={Printer}
              title="Print documents"
              onClick={() => {
                toast.info('Choose a document type on Printouts');
                navigate(paths.admin.printouts);
              }}
            />
          </>
        ) : null
      }>
      {data ? (
        <>
          <Card className="mb-5 flex items-start gap-3 border-info/30 bg-info-light">
            <ShieldCheck className="mt-0.5 size-5 text-info" />
            <div>
              <p className="font-semibold text-info">Access logged for compliance</p>
              <p className="text-sm text-ink-secondary">Opening this record writes an entry in the admin access log.</p>
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="mb-1 text-base font-semibold">Personal details</h2>
              <InfoRow label="Phone" value={data.phone} />
              <InfoRow label="Email" value={data.email} />
              <InfoRow label="DOB" value={data.dob} />
              <InfoRow label="Gender" value={data.gender} />
              <InfoRow label="Blood group" value={data.bloodGroup} />
              <InfoRow label="Address" value={data.address} />
              <InfoRow label="Emergency" value={data.emergencyContact} last />
            </Card>
            <Card className="self-start">
              <h2 className="mb-1 text-base font-semibold">Care &amp; billing</h2>
              <InfoRow label="Assigned doctor" value={data.assignedDoctor} />
              <InfoRow label="Last visit" value={data.lastVisit} />
              <InfoRow label="Active treatment" value={data.activeTreatment} />
              <InfoRow label="Dues" value={rupees(data.dues)} last />
            </Card>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div>
              <SectionHeader title="Recent appointments" />
              <DataTable
                rows={data.recentAppointments || []}
                empty="No appointments on file"
                onRowClick={a => navigate(paths.appointment(a.id))}
                columns={[
                  { key: 'date', label: 'Date' },
                  { key: 'time', label: 'Time' },
                  { key: 'doctorName', label: 'Doctor' },
                  { key: 'status', label: 'Status', className: 'capitalize' },
                ]}
              />
            </div>
            <div>
              <SectionHeader title="Prescriptions" />
              <DataTable
                rows={data.prescriptions || []}
                empty="No prescriptions"
                onRowClick={p => navigate(paths.prescription(p.id))}
                columns={[
                  { key: 'date', label: 'Date' },
                  { key: 'doctorName', label: 'Doctor' },
                  { key: 'summary', label: 'Medicines' },
                ]}
              />
            </div>
          </div>

          <div className="mt-6">
            <SectionHeader title="Treatment payments" />
            <DataTable
              rows={data.charges || []}
              empty="No payment requests"
              columns={[
                { key: 'treatment', label: 'Treatment' },
                { key: 'amount', label: 'Amount', align: 'right', render: c => rupees(c.amount) },
                {
                  key: 'status',
                  label: 'Status',
                  render: c => (
                    <span className={c.status === 'Pending' ? 'font-semibold text-danger' : c.status === 'Paid' ? 'text-success' : 'text-ink-muted'}>
                      {c.status}
                    </span>
                  ),
                },
                { key: 'createdAt', label: 'Raised', render: c => formatWhen(c.createdAt) },
              ]}
            />
          </div>
        </>
      ) : null}
    </AdminPage>
  );
}
