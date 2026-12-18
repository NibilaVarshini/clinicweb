import { FileText, Image } from 'lucide-react';
import RecordTable from '../../../components/RecordTable';
import { formatDate } from '../../../utils/date';
import Section from './Section';

/** Notes (chart notes and consultation notes) and uploaded medical documents. */
export default function NotesDocumentsTab({ vm, act }) {
  const { notes, chart } = vm;
  return (
    <div className="grid gap-x-6 lg:grid-cols-2">
      <Section title="Notes" onAdd={act.canEditChart ? () => act.openAdd('note') : undefined}>
        <RecordTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'note', label: 'Note' },
          ]}
          rows={notes.map(n => ({ id: n.id, date: n.date ? formatDate(n.date) : '—', note: n.text }))}
          onRowClick={act.canEditChart ? act.openNote : undefined}
          empty="No notes yet."
        />
      </Section>

      <Section title="Medical documents" onAdd={act.canEditChart && !act.saving ? act.addDocument : undefined} addLabel="Upload">
        <RecordTable
          columns={[
            { key: 'name', label: 'Document' },
            { key: 'uploaded', label: 'Uploaded' },
          ]}
          rows={chart.documents.map(d => {
            const Icon = d.isImage ? Image : FileText;
            return {
              id: d.id,
              name: (
                <span className="inline-flex items-center gap-2">
                  <Icon className="size-4 shrink-0 text-ink-muted" /> {d.name}
                </span>
              ),
              uploaded: d.uploadedOn ? formatDate(d.uploadedOn) : '—',
            };
          })}
          onRowClick={act.openDocument}
          empty={act.saving ? 'Uploading…' : 'No documents uploaded.'}
        />
      </Section>
    </div>
  );
}
