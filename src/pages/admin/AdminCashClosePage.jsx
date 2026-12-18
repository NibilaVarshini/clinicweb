import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Button, Card, InfoRow, TextField } from '../../components/ui';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getCashClosing, submitCashClosing } from '../../services/billingApi';
import { formatWhen, rupees } from '../../utils/format';
import { AdminPage, FormCard, Wide } from './adminParts';

export default function AdminCashClosePage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(getCashClosing);
  const [countedCash, setCountedCash] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const onClose = async () => {
    if (countedCash === '' || Number.isNaN(Number(countedCash))) {
      toast.error('Enter counted cash');
      return;
    }
    setSaving(true);
    try {
      await submitCashClosing({ countedCash, notes });
      toast.success('Cash closing saved');
      setCountedCash('');
      setNotes('');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not close');
    } finally {
      setSaving(false);
    }
  };

  const variance = data?.closed ? data.difference : null;

  return (
    <AdminPage title="Cash closing" subtitle={data?.date} ready={!!data} loading={loading} error={error} onRetry={reload}>
      {data ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <h2 className="mb-2 text-base font-semibold">Today’s drawer</h2>
            <InfoRow label="Opening cash" value={rupees(data.openingCash)} />
            <InfoRow label="Cash collected today" value={rupees(data.cashCollected)} />
            <InfoRow label="Cash refunded today" value={rupees(data.cashRefunded)} />
            <InfoRow label="Expected in drawer" value={rupees(data.expectedCash)} />
            <InfoRow label="UPI total (reference)" value={rupees(data.upiTotal)} last />
          </Card>

          {data.closed ? (
            <Card>
              <h2 className="mb-2 text-base font-semibold text-success">Closed for today</h2>
              <InfoRow label="Counted cash" value={rupees(data.countedCash)} />
              <InfoRow label="Variance" value={variance === 0 ? 'Matched' : rupees(variance)} />
              <InfoRow label="Closed by" value={data.closedBy || '—'} />
              <InfoRow label="Closed at" value={formatWhen(data.closedAt)} last />
              {data.notes ? <p className="mt-3 rounded-lg bg-surface-alt p-3 text-sm text-ink-secondary">{data.notes}</p> : null}
            </Card>
          ) : (
            <FormCard title="End-of-day count" onSubmit={onClose} className="mb-0">
              <Wide>
                <TextField
                  label="Counted cash (₹)"
                  type="number"
                  min="0"
                  value={countedCash}
                  onChange={e => setCountedCash(e.target.value)}
                  placeholder={String(data.expectedCash)}
                />
              </Wide>
              <Wide>
                <TextField label="Notes" multiline value={notes} onChange={e => setNotes(e.target.value)} placeholder="Variance reason, if any" />
              </Wide>
              <Wide>
                <Button type="submit" icon={Lock} title="Lock cash closing" loading={saving} />
              </Wide>
            </FormCard>
          )}
        </div>
      ) : null}
    </AdminPage>
  );
}
