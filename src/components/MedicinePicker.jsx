import { useEffect, useRef, useState } from 'react';
import { Loader2, Pill, Plus, Search } from 'lucide-react';
import { Modal } from './ui';
import medicineService from '../services/medicineService';
import { rupees } from '../utils/format';

/**
 * Dialog: search the catalogue, or use the typed name as a custom medicine.
 * `showPrice` shows each medicine's catalogue price (for billing).
 */
export default function MedicinePicker({ open, onClose, onPick, showPrice = false }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const requestId = useRef(0);

  useEffect(() => {
    if (!open) return undefined;
    const id = (requestId.current += 1);
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const list = await medicineService.search(query);
        if (id === requestId.current) setResults(list);
      } catch (e) {
        if (id === requestId.current) setSearchError(e.message || 'Could not search medicines');
      } finally {
        if (id === requestId.current) setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, open]);

  const close = () => {
    setQuery('');
    onClose();
  };
  const pick = medicine => {
    onPick(medicine);
    close();
  };

  const typed = query.trim();
  const exact = results.some(r => r.name.toLowerCase() === typed.toLowerCase());

  return (
    <Modal open={open} onClose={close} title="Add medicine">
      <label className="relative block">
        <span className="sr-only">Search the clinic catalogue</span>
        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-ink-muted" />
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search the clinic catalogue"
          autoFocus
          autoComplete="off"
          className="w-full rounded-lg border border-border bg-surface py-2 pr-9 pl-9 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        {searching ? <Loader2 className="absolute top-2.5 right-3 size-4 animate-spin text-primary" /> : null}
      </label>
      {searchError ? <p className="mt-2 text-sm text-danger">{searchError}</p> : null}
      <ul className="mt-3 flex max-h-80 flex-col overflow-y-auto">
        {results.map(item => (
          <li key={item.id}>
            <button type="button" onClick={() => pick(item)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-surface-alt">
              <Pill className="size-4 shrink-0 text-primary" />
              <span>
                <span className="block text-sm font-medium">{item.name}</span>
                {item.type || item.category ? (
                  <span className="block text-xs text-ink-muted">{[item.type, item.category].filter(Boolean).join(' · ')}</span>
                ) : null}
              </span>
              {showPrice ? (
                <span className={`ml-auto shrink-0 text-sm ${item.price != null ? 'font-medium' : 'text-ink-muted'}`}>
                  {item.price != null ? rupees(item.price) : 'No price'}
                </span>
              ) : null}
            </button>
          </li>
        ))}
        {!results.length && !searching && typed ? (
          <li className="px-2 py-3 text-sm text-ink-muted">No catalogue medicine matches “{typed}”.</li>
        ) : null}
        {typed.length >= 2 && !exact ? (
          <li className="mt-1 border-t border-border pt-1">
            <button type="button" onClick={() => pick({ id: null, name: typed })} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-surface-alt">
              <Plus className="size-4 shrink-0 text-primary" />
              <span>
                <span className="block text-sm font-medium">Use “{typed}”</span>
                <span className="block text-xs text-ink-muted">Add as a custom medicine (not in the catalogue)</span>
              </span>
            </button>
          </li>
        ) : null}
      </ul>
    </Modal>
  );
}
