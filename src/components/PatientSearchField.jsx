import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search, UserPlus, UserRound, X } from 'lucide-react';
import { Field } from './ui';
import inputClass from './ui/inputClass';
import patientService from '../services/patientService';

const PAGE_SIZE = 20;

/** `text` with the first case-insensitive match of `query` in bold. */
function Highlight({ text, query }) {
  const value = String(text || '');
  const at = query ? value.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return value;
  return (
    <>
      {value.slice(0, at)}
      <strong className="font-semibold text-ink">{value.slice(at, at + query.length)}</strong>
      {value.slice(at + query.length)}
    </>
  );
}

/**
 * Find a patient by mobile number, email, name or patient ID and pick one.
 * Clicking the field lists every patient (newest first, more load on scroll);
 * typing narrows the list to the matches.
 * `value` is the chosen patient (or null); `onChange(patient | null)`.
 * `newPatientHref` adds a Register new patient link when nothing matches.
 */
export default function PatientSearchField({
  label = 'Patient',
  value,
  onChange,
  error,
  placeholder = 'Mobile number, email, name or patient ID',
  newPatientHref,
}) {
  const listId = useId();
  const inputRef = useRef(null);
  const requestId = useRef(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // Page 1 of all patients, so reopening the field lists them at once.
  const allPatients = useRef(null);

  const typed = query.trim();

  // Page 1 for what is typed (all patients when nothing is), whenever the list opens or the text changes.
  useEffect(() => {
    if (!open) return undefined;
    const id = (requestId.current += 1);
    if (!typed && allPatients.current) {
      // Show the cached list at once while it refreshes.
      setResults(allPatients.current.patients);
      setTotal(allPatients.current.total);
      setPage(1);
    }
    const timer = setTimeout(
      async () => {
        setSearching(true);
        setSearchError('');
        try {
          const res = await patientService.listPage({ search: typed || undefined, page: 1, limit: PAGE_SIZE });
          if (id !== requestId.current) return;
          if (!typed) allPatients.current = res;
          setResults(res.patients);
          setTotal(res.total);
          setPage(1);
          setActive(0);
        } catch (e) {
          if (id === requestId.current) setSearchError(e.message || 'Could not load patients');
        } finally {
          if (id === requestId.current) setSearching(false);
        }
      },
      typed ? 300 : 0,
    );
    return () => clearTimeout(timer);
  }, [typed, open]);

  const hasMore = results.length < total;

  /** Appends the next page; dropped if the text changed meanwhile. */
  const loadMore = async () => {
    if (!hasMore || loadingMore || searching) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const res = await patientService.listPage({ search: typed || undefined, page: page + 1, limit: PAGE_SIZE });
      if (id !== requestId.current) return;
      setResults(list => [...list, ...res.patients.filter(p => !list.some(x => x.id === p.id))]);
      setTotal(res.total);
      setPage(page + 1);
    } catch (e) {
      if (id === requestId.current) setSearchError(e.message || 'Could not load more patients');
    } finally {
      setLoadingMore(false);
    }
  };

  const onListScroll = e => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 48) loadMore();
  };

  // Keep the keyboard-highlighted patient in view.
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, listId]);

  const pick = patient => {
    onChange(patient);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const clear = () => {
    onChange(null);
    // The input mounts again once the chip is gone.
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const onKeyDown = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      if (active >= results.length - 3) loadMore();
      setActive(i => (results.length ? Math.min(i + 1, results.length - 1) : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      // Never submit the booking form from the search box.
      e.preventDefault();
      if (open && results[active]) pick(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  if (value) {
    return (
      <Field label={label} error={error}>
        {id => (
          <div
            id={id}
            className="flex items-center gap-3 rounded-lg border border-border bg-surface-alt px-3 py-1.5 text-sm">
            <UserRound className="size-4 shrink-0 text-primary" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{value.name}</span>
              <span className="truncate text-xs text-ink-muted">
                {[value.patientCode, value.phone, value.email].filter(Boolean).join(' · ')}
              </span>
            </span>
            <button
              type="button"
              onClick={clear}
              aria-label={`Change patient (${value.name})`}
              title="Change patient"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
        )}
      </Field>
    );
  }

  const showList = open;
  const activeId = showList && results[active] ? `${listId}-${active}` : undefined;

  return (
    <Field label={label} error={error}>
      {id => (
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-ink-muted" />
          <input
            id={id}
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            aria-invalid={!!error}
            autoComplete="off"
            value={query}
            placeholder={placeholder}
            onChange={e => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
            className={`${inputClass(error, true)} pr-9`}
          />
          {searching ? <Loader2 className="absolute top-2.5 right-3 size-4 animate-spin text-ink-muted" /> : null}

          {showList ? (
            <div
              // Keep focus in the input (scrollbar drags and clicks inside must not close the list).
              onMouseDown={e => e.preventDefault()}
              className="absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
              {results.length ? (
                <>
                  <p className="border-b border-border px-3 py-1.5 text-xs font-medium text-ink-muted">
                    {typed ? `${total} match${total === 1 ? '' : 'es'} for “${typed}”` : `All patients · ${total}`}
                  </p>
                  <ul
                    id={listId}
                    role="listbox"
                    aria-label={typed ? 'Matching patients' : 'All patients'}
                    onScroll={onListScroll}
                    className="max-h-72 overflow-y-auto py-1">
                    {results.map((p, i) => (
                      <li
                        key={p.id}
                        id={`${listId}-${i}`}
                        role="option"
                        aria-selected={i === active}
                        // mousedown, so the pick lands before the input's blur closes the list
                        onMouseDown={e => {
                          e.preventDefault();
                          pick(p);
                        }}
                        onMouseEnter={() => setActive(i)}
                        className={`flex cursor-pointer flex-col px-3 py-2 text-sm ${i === active ? 'bg-primary-light' : ''}`}>
                        <span className="truncate font-medium">
                          <Highlight text={p.name} query={typed} />
                        </span>
                        <span className="truncate text-xs text-ink-muted">
                          {[p.patientCode, p.phone, p.email]
                            .filter(Boolean)
                            .map((part, n) => (
                              <span key={n}>
                                {n ? ' · ' : ''}
                                <Highlight text={part} query={typed} />
                              </span>
                            ))}
                        </span>
                      </li>
                    ))}
                    {hasMore ? (
                      <li role="presentation" className="flex items-center gap-2 px-3 py-2 text-xs text-ink-muted">
                        {loadingMore ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        {loadingMore ? 'Loading more…' : `Scroll for more (${results.length} of ${total})`}
                      </li>
                    ) : null}
                  </ul>
                </>
              ) : (
                <div id={listId} role="listbox" aria-label="Matching patients" className="px-3 py-3 text-sm">
                  {searchError ? (
                    <p className="text-danger">{searchError}</p>
                  ) : searching ? (
                    <p className="text-ink-muted">{typed ? 'Searching…' : 'Loading patients…'}</p>
                  ) : (
                    <p className="text-ink-muted">{typed ? `No patient matches “${typed}”.` : 'No patients registered yet.'}</p>
                  )}
                  {newPatientHref && !searching && !searchError ? (
                    <Link to={newPatientHref} className="mt-2 inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                      <UserPlus className="size-4" />
                      Register new patient
                    </Link>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </Field>
  );
}
