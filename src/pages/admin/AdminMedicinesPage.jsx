import { useEffect, useState } from 'react';
import { Pill, Save } from 'lucide-react';
import { Button, Card, EmptyState, SearchBar } from '../../components/ui';
import { inputClass } from '../../components/ui/inputClass';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import medicineService from '../../services/medicineService';
import { rupees } from '../../utils/format';
import { AdminPage } from './adminParts';

/** Typed price -> number, null (cleared) or undefined (invalid). */
function parsePrice(text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && Number(n.toFixed(2)) === n ? n : undefined;
}

/**
 * Admin: catalogue prices for medicines. Reception bills fill medicine lines
 * from these prices (the desk can still change them per bill).
 */
export default function AdminMedicinesPage() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, reload } = useAsync(() => medicineService.list({ search, limit: 100 }), [search]);
  const medicines = data?.medicines || [];

  const draftOf = m => (drafts[m.id] !== undefined ? drafts[m.id] : m.price != null ? String(m.price) : '');
  const changed = m => {
    const price = parsePrice(draftOf(m));
    return price === undefined || price !== (m.price ?? null);
  };

  const save = async m => {
    const price = parsePrice(draftOf(m));
    if (price === undefined) {
      toast.error('Enter a price of 0 or more, with at most 2 decimals');
      return;
    }
    setSavingId(m.id);
    try {
      const saved = await medicineService.setPrice(m.id, price);
      toast.success(saved.price != null ? `${saved.name}: ${rupees(saved.price)}` : `${saved.name}: price cleared`);
      setDrafts(d => {
        const next = { ...d };
        delete next[m.id];
        return next;
      });
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save the price');
    } finally {
      setSavingId(null);
    }
  };

  const unpriced = medicines.filter(m => m.price == null).length;

  return (
    <AdminPage
      title="Medicine prices"
      subtitle={data ? `${medicines.length} medicines${unpriced ? ` · ${unpriced} without a price` : ''}` : undefined}
      loading={loading}
      error={error}
      ready={!!data}
      onRetry={reload}>
      <SearchBar value={query} onChange={setQuery} placeholder="Search medicines" className="mb-4 max-w-md" />
      <p className="mb-4 text-sm text-ink-secondary">
        Reception bills use these prices for prescribed medicines. Leave a price empty if it varies. The desk then enters it on each bill.
      </p>
      {medicines.length ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-surface-alt text-left text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Medicine</th>
                <th className="px-4 py-2 font-medium">Type / category</th>
                <th className="px-4 py-2 font-medium">Price per unit (₹)</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {medicines.map(m => (
                <tr key={m.id} className="border-t border-border">
                  <td className="px-4 py-2 font-medium">{m.name}</td>
                  <td className="px-4 py-2 text-ink-secondary">{[m.type, m.category].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      aria-label={`Price of ${m.name}`}
                      placeholder="Not set"
                      value={draftOf(m)}
                      onChange={e => setDrafts(d => ({ ...d, [m.id]: e.target.value }))}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && changed(m)) save(m);
                      }}
                      className={`${inputClass(parsePrice(draftOf(m)) === undefined)} max-w-36`}
                    />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Button
                      size="sm"
                      variant="soft"
                      icon={Save}
                      title="Save"
                      onClick={() => save(m)}
                      loading={savingId === m.id}
                      disabled={!changed(m) || (!!savingId && savingId !== m.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState icon={Pill} title={search ? 'No medicine matches' : 'No medicines in the catalogue'} />
      )}
    </AdminPage>
  );
}
