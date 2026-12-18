import { Pencil, Plus } from 'lucide-react';
import { Card, SectionHeader } from '../../../components/ui';

/** Section title with an optional Edit (pencil) or Add (plus) button, then its content. */
export default function Section({ title, onEdit, onAdd, addLabel = 'Add', children }) {
  const action = onEdit || onAdd;
  return (
    <section className="mb-6">
      <SectionHeader title={title} onAdd={action} addIcon={onEdit ? Pencil : Plus} addLabel={onEdit ? 'Edit' : addLabel} />
      {children}
    </section>
  );
}

export function Subhead({ children }) {
  return <p className="mt-4 mb-2 text-sm font-semibold text-ink-secondary first:mt-0">{children}</p>;
}

export function Muted({ children }) {
  return (
    <Card>
      <p className="text-sm text-ink-muted">{children}</p>
    </Card>
  );
}
