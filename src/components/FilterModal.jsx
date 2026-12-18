import { useEffect, useState } from 'react';
import { Button, ChipFilter, Modal } from './ui';

/**
 * sections: [{ key, title, options: [{ label, value }] }]
 * values:   { [key]: value }
 */
export default function FilterModal({ open, onClose, sections = [], values = {}, onApply, defaults = {} }) {
  const [draft, setDraft] = useState(values);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the draft each time the dialog opens
    if (open) setDraft(values);
  }, [open, values]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Filters"
      footer={
        <>
          <Button variant="ghost" title="Reset" onClick={() => setDraft(defaults)} />
          <Button
            title="Apply filters"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          />
        </>
      }>
      <div className="flex flex-col gap-5">
        {sections.map(section => (
          <div key={section.key}>
            <p className="mb-2 text-sm font-semibold text-ink-secondary">{section.title}</p>
            <ChipFilter options={section.options} value={draft[section.key]} onChange={v => setDraft(d => ({ ...d, [section.key]: v }))} />
          </div>
        ))}
      </div>
    </Modal>
  );
}
