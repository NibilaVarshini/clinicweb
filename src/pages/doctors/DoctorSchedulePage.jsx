import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Copy, Plus, Save, X } from 'lucide-react';
import { Button, Card, ErrorState, PageHeader, Select, Spinner, cx } from '../../components/ui';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { canEditSchedule } from '../../constants/permissions';
import { DAY_LONG, WEEK_ORDER, nextShift, summarizeDay, timeOptions, validateDay } from '../../utils/schedule';

const TIME_OPTIONS = timeOptions(15);

/** Admin (any doctor) or a doctor (own) edits weekly working hours: one or more shifts per day. */
export default function DoctorSchedulePage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const allowed = canEditSchedule(user, can, id);
  const isOwn = user?.doctorId != null && String(user.doctorId) === String(id);
  const [week, setWeek] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { data, loading, error, reload } = useAsync(async () => {
    if (!allowed) return null;
    const [schedule, name] = await Promise.all([
      doctorService.getSchedule(id),
      // The name only labels the page; it comes with the link when opened from the doctor page.
      location.state?.name || isOwn ? Promise.resolve(location.state?.name || '') : doctorService.get(id).then(d => d.name).catch(() => ''),
    ]);
    return { schedule, name };
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the editable copy starts from the loaded week
    if (data?.schedule) setWeek(data.schedule);
  }, [data]);

  const dayErrors = useMemo(() => (week ? week.map(validateDay) : []), [week]);

  if (!allowed) {
    return (
      <>
        <PageHeader title="Weekly schedule" back />
        <ErrorState message="You can only change your own schedule." />
      </>
    );
  }
  if (!week) {
    return (
      <>
        <PageHeader title="Weekly schedule" back />
        {loading || !error ? <Spinner /> : <ErrorState message={error} onRetry={reload} />}
      </>
    );
  }

  const updateDay = (dayIndex, change) => {
    setFormError('');
    setWeek(prev => prev.map((d, i) => (i === dayIndex ? { ...d, ...change(d) } : d)));
  };

  const toggleDay = (dayIndex, on) => updateDay(dayIndex, d => ({ shifts: on ? (d.shifts.length ? d.shifts : [nextShift(d)]) : [] }));

  const setShift = (dayIndex, shiftIndex, key, value) =>
    updateDay(dayIndex, d => ({ shifts: d.shifts.map((s, i) => (i === shiftIndex ? { ...s, [key]: value } : s)) }));

  const addShift = dayIndex => updateDay(dayIndex, d => ({ shifts: [...d.shifts, nextShift(d)] }));

  const removeShift = (dayIndex, shiftIndex) => updateDay(dayIndex, d => ({ shifts: d.shifts.filter((_, i) => i !== shiftIndex) }));

  const copyToAll = async dayIndex => {
    const source = week[dayIndex];
    const ok = await confirm({
      title: 'Copy to all days?',
      message: `Every other day will get ${DAY_LONG[dayIndex]}'s hours${source.shifts.length ? ` (${summarizeDay(source)})` : ' (day off)'}.`,
      confirmText: 'Copy',
    });
    if (!ok) return;
    setFormError('');
    setWeek(prev => prev.map(d => ({ ...d, shifts: source.shifts.map(s => ({ ...s })) })));
  };

  const onSave = async () => {
    if (dayErrors.some(Boolean)) {
      setFormError('Fix the highlighted days before saving.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await doctorService.saveSchedule(id, week);
      toast.success('Schedule updated');
      navigate(-1);
    } catch (e) {
      setFormError(e.message || 'Could not save the schedule');
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Weekly schedule"
        subtitle={isOwn ? 'Your working hours' : data?.name}
        back
        actions={<Button title="Save schedule" icon={Save} onClick={onSave} loading={submitting} />}
      />
      <div className="grid gap-3 lg:grid-cols-2">
        {WEEK_ORDER.map(dayIndex => {
          const day = week[dayIndex];
          const on = day.shifts.length > 0;
          const dayError = dayErrors[dayIndex];
          return (
            <Card key={dayIndex} className={cx(dayError && 'border-danger')}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{DAY_LONG[dayIndex]}</p>
                  <p className="text-sm text-ink-secondary">{on ? summarizeDay(day) : 'Day off'}</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-secondary">
                  <span>{on ? 'Working' : 'Off'}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={on}
                    onChange={e => toggleDay(dayIndex, e.target.checked)}
                    aria-label={`${DAY_LONG[dayIndex]} working`}
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 rounded-full bg-border transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
                </label>
              </div>

              {day.shifts.map((shift, shiftIndex) => (
                <div key={shiftIndex} className="mt-3 flex items-end gap-2">
                  <Select
                    className="flex-1"
                    label={shiftIndex === 0 ? 'Start' : undefined}
                    aria-label="Start"
                    placeholder={null}
                    value={shift.start}
                    options={TIME_OPTIONS}
                    onValueChange={v => setShift(dayIndex, shiftIndex, 'start', v)}
                  />
                  <Select
                    className="flex-1"
                    label={shiftIndex === 0 ? 'End' : undefined}
                    aria-label="End"
                    placeholder={null}
                    value={shift.end}
                    options={TIME_OPTIONS}
                    onValueChange={v => setShift(dayIndex, shiftIndex, 'end', v)}
                  />
                  <button
                    type="button"
                    onClick={() => removeShift(dayIndex, shiftIndex)}
                    aria-label="Remove shift"
                    className="mb-1 rounded-lg p-1.5 text-ink-muted hover:bg-surface-alt hover:text-danger">
                    <X className="size-5" />
                  </button>
                </div>
              ))}

              {dayError ? <p className="mt-2 text-xs text-danger">{dayError}</p> : null}

              {on ? (
                <div className="mt-3 flex flex-wrap gap-4 border-t border-border pt-3">
                  <button type="button" onClick={() => addShift(dayIndex)} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    <Plus className="size-4" /> Add shift
                  </button>
                  <button type="button" onClick={() => copyToAll(dayIndex)} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    <Copy className="size-4" /> Copy to all days
                  </button>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>

      {formError ? (
        <p role="alert" className="mt-4 rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      ) : null}
      <div className="mt-4 flex justify-end">
        <Button title="Save schedule" icon={Save} onClick={onSave} loading={submitting} />
      </div>
    </>
  );
}
