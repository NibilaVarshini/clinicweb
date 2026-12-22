import { useCallback, useState } from 'react';
import { Dumbbell, Plus, Trash2 } from 'lucide-react';
import { Button, Card, DateInput, Modal, Select, StatusBadge, TextField } from '../../../components/ui';
import RecordTable from '../../../components/RecordTable';
import useToast from '../../../hooks/useToast';
import treatmentService from '../../../services/treatmentService';
import { formatDate, todayISO } from '../../../utils/date';
import Section from './Section';

const STATUS_STYLE = {
  active: { label: 'Active', color: '#22A06B', bg: '#E3F6EC' },
  completed: { label: 'Completed', color: '#2F80ED', bg: '#E6F0FD' },
  cancelled: { label: 'Cancelled', color: '#4A5B70', bg: '#F1F5F8' },
};

const EMPTY_EXERCISE = { name: '', reps: '', instructions: '' };
const emptyPlan = () => ({
  title: '',
  totalSessions: '10',
  frequency: '3 sessions / week',
  startDate: todayISO(),
  doctorId: '',
  notes: '',
  exercises: [{ ...EMPTY_EXERCISE }],
});

const LOG_COLUMNS = [
  { key: 'session', label: 'Session' },
  { key: 'date', label: 'Date' },
  { key: 'pain', label: 'Pain' },
  { key: 'note', label: 'Note' },
  { key: 'recordedBy', label: 'Recorded by' },
];

function PlanCard({ plan, doctorName, canRecord, onRecord }) {
  const pct = plan.totalSessions ? Math.round((plan.completedSessions / plan.totalSessions) * 100) : 0;
  const style = STATUS_STYLE[plan.status] || STATUS_STYLE.active;
  // Every recorded session, newest first (usually recorded by the nurse).
  const logRows = [...plan.progress].reverse().map(entry => ({
    id: `${entry.session}-${entry.date}`,
    session: `Session ${entry.session}`,
    date: formatDate(entry.date),
    pain: entry.painScore != null ? `${entry.painScore}/10` : '',
    note: entry.note,
    recordedBy: entry.recordedBy,
  }));
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">{plan.title}</p>
          <p className="text-sm text-ink-secondary">
            Started {formatDate(plan.startDate)}
            {plan.frequency ? ` · ${plan.frequency}` : ''}
            {doctorName ? ` · ${doctorName}` : ''}
          </p>
        </div>
        <StatusBadge label={style.label} color={style.color} bg={style.bg} />
      </div>

      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-ink-secondary">
          <span>
            {plan.completedSessions} of {plan.totalSessions} sessions
          </span>
          <span>{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-alt" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {plan.exercises.length ? (
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
          {plan.exercises.map(ex => (
            <li key={ex.exerciseId} className="flex items-start gap-2 px-3 py-2 text-sm">
              <Dumbbell className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                <span className="font-medium">{ex.name}</span>
                {ex.reps ? <span className="text-ink-secondary"> · {ex.reps}</span> : null}
                {ex.instructions ? <span className="block text-xs text-ink-muted">{ex.instructions}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {plan.notes ? <p className="mt-3 text-sm whitespace-pre-line text-ink-secondary">{plan.notes}</p> : null}

      <div className="mt-3">
        <p className="mb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">Session log</p>
        <RecordTable columns={LOG_COLUMNS} rows={logRows} empty="No sessions recorded yet." />
      </div>

      {canRecord && plan.status === 'active' && plan.completedSessions < plan.totalSessions ? (
        <Button className="mt-3" size="sm" variant="soft" icon={Plus} title="Record session" onClick={() => onRecord(plan)} />
      ) : null}
    </Card>
  );
}

/**
 * The patient's treatment plans (GET /treatment-plans?patient_id=…). Admins and
 * doctors add plans (`canManage`); nurses, doctors and admins record each day's
 * session (`canRecord`), shown in every plan's session log. `onChanged` reloads the page data.
 */
export default function TreatmentPlans({ patientId, plans = [], doctorsById = {}, canManage, canRecord, isAdmin, onChanged }) {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [session, setSession] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const closeForm = useCallback(() => !saving && setForm(null), [saving]);
  const closeSession = useCallback(() => !saving && setSession(null), [saving]);

  const doctorOptions = Object.values(doctorsById).map(d => ({ label: d.name, value: String(d.id) }));
  const setField = key => e => setForm(f => ({ ...f, [key]: e.target.value }));
  const setExercise = (i, key) => e =>
    setForm(f => ({ ...f, exercises: f.exercises.map((ex, j) => (j === i ? { ...ex, [key]: e.target.value } : ex)) }));

  const openForm = () => {
    setError('');
    setForm(emptyPlan());
  };

  const savePlan = async e => {
    e.preventDefault();
    const total = Number(form.totalSessions);
    if (form.title.trim().length < 2) return setError('Enter a plan title');
    if (!Number.isInteger(total) || total < 1 || total > 500) return setError('Total sessions must be a whole number from 1 to 500');
    setSaving(true);
    setError('');
    try {
      await treatmentService.create({
        patientId,
        doctorId: isAdmin && form.doctorId ? form.doctorId : undefined,
        title: form.title,
        totalSessions: total,
        frequency: form.frequency,
        startDate: form.startDate,
        notes: form.notes,
        exercises: form.exercises,
      });
      toast.success('Treatment plan added');
      setForm(null);
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Could not save the plan');
    } finally {
      setSaving(false);
    }
  };

  const saveSession = async e => {
    e.preventDefault();
    const pain = session.painScore;
    if (pain !== '' && !(Number.isInteger(Number(pain)) && Number(pain) >= 0 && Number(pain) <= 10)) {
      return setError('Pain must be a whole number from 0 to 10');
    }
    setSaving(true);
    setError('');
    try {
      const updated = await treatmentService.recordProgress(session.plan, {
        date: session.date,
        note: session.note,
        painScore: pain,
      });
      toast.success(updated.status === 'completed' ? 'Session recorded · plan completed' : 'Session recorded');
      setSession(null);
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Could not record the session');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Treatment plans" onAdd={canManage ? openForm : undefined} addLabel="Add plan">
      {plans.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {plans.map(plan => (
            <PlanCard
              key={plan.id}
              plan={plan}
              doctorName={plan.doctorName || doctorsById[plan.doctorId]?.name}
              canRecord={canRecord}
              onRecord={p => {
                setError('');
                setSession({ plan: p, date: todayISO(), note: '', painScore: '' });
              }}
            />
          ))}
        </div>
      ) : (
        <Card>
          <p className="text-sm text-ink-muted">No treatment plan yet.</p>
        </Card>
      )}

      <Modal
        open={!!form}
        onClose={closeForm}
        size="lg"
        title="Add treatment plan"
        footer={
          <>
            <Button variant="outline" title="Cancel" onClick={closeForm} disabled={saving} />
            <Button type="submit" form="plan-form" title="Save plan" loading={saving} />
          </>
        }>
        {form ? (
          <form id="plan-form" onSubmit={savePlan} className="grid gap-3 sm:grid-cols-2">
            <TextField className="sm:col-span-2" label="Title" required value={form.title} onChange={setField('title')} placeholder="e.g. Knee rehab — phase 1" />
            <TextField label="Total sessions" required type="number" min="1" max="500" value={form.totalSessions} onChange={setField('totalSessions')} />
            <TextField label="Frequency" value={form.frequency} onChange={setField('frequency')} placeholder="3 sessions / week" />
            <DateInput label="Start date" value={form.startDate} onChange={setField('startDate')} />
            {isAdmin ? (
              <Select label="Doctor" placeholder="No doctor" options={doctorOptions} value={form.doctorId} onChange={setField('doctorId')} />
            ) : null}
            <TextField className="sm:col-span-2" label="Notes" multiline value={form.notes} onChange={setField('notes')} />

            <div className="sm:col-span-2">
              <p className="mb-2 text-sm font-medium text-ink-secondary">Exercises</p>
              <div className="flex flex-col gap-2">
                {form.exercises.map((ex, i) => (
                  <div key={i} className="grid items-end gap-2 sm:grid-cols-[1.2fr_0.8fr_1.5fr_auto]">
                    <TextField label={i === 0 ? 'Name' : undefined} aria-label="Exercise name" value={ex.name} onChange={setExercise(i, 'name')} placeholder="Quad sets" />
                    <TextField label={i === 0 ? 'Reps' : undefined} aria-label="Reps" value={ex.reps} onChange={setExercise(i, 'reps')} placeholder="3 × 10" />
                    <TextField
                      label={i === 0 ? 'Instructions' : undefined}
                      aria-label="Instructions"
                      value={ex.instructions}
                      onChange={setExercise(i, 'instructions')}
                      placeholder="Hold 5 seconds"
                    />
                    <button
                      type="button"
                      aria-label="Remove exercise"
                      onClick={() => setForm(f => ({ ...f, exercises: f.exercises.filter((_, j) => j !== i) }))}
                      className="mb-1 rounded-lg p-2 text-ink-muted hover:bg-danger-light hover:text-danger">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
              <Button
                className="mt-2"
                size="sm"
                variant="ghost"
                icon={Plus}
                title="Add exercise"
                onClick={() => setForm(f => ({ ...f, exercises: [...f.exercises, { ...EMPTY_EXERCISE }] }))}
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-danger sm:col-span-2">
                {error}
              </p>
            ) : null}
          </form>
        ) : null}
      </Modal>

      <Modal
        open={!!session}
        onClose={closeSession}
        title={session ? `Record session ${session.plan.completedSessions + 1} of ${session.plan.totalSessions}` : 'Record session'}
        footer={
          <>
            <Button variant="outline" title="Cancel" onClick={closeSession} disabled={saving} />
            <Button type="submit" form="session-form" title="Save session" loading={saving} />
          </>
        }>
        {session ? (
          <form id="session-form" onSubmit={saveSession} className="grid gap-3 sm:grid-cols-2">
            <DateInput label="Date" maxDate={todayISO()} value={session.date} onChange={e => setSession(s => ({ ...s, date: e.target.value }))} />
            <TextField
              label="Pain (0–10)"
              type="number"
              min="0"
              max="10"
              value={session.painScore}
              onChange={e => setSession(s => ({ ...s, painScore: e.target.value }))}
            />
            <TextField className="sm:col-span-2" label="Note" multiline value={session.note} onChange={e => setSession(s => ({ ...s, note: e.target.value }))} />
            {error ? (
              <p role="alert" className="text-sm text-danger sm:col-span-2">
                {error}
              </p>
            ) : null}
          </form>
        ) : null}
      </Modal>
    </Section>
  );
}
