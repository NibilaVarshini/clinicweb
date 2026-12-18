import { useCallback, useMemo, useRef, useState } from 'react';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { DialogContext } from './contexts';


/**
 * Promise-based confirmation dialog:
 *   const ok = await confirm({ title, message, confirmText, destructive });
 */
export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    options =>
      new Promise(resolve => {
        resolver.current = resolve;
        setDialog(options);
      }),
    [],
  );

  const close = useCallback(result => {
    setDialog(null);
    resolver.current?.(result);
    resolver.current = null;
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      <ConfirmDialog
        open={!!dialog}
        title={dialog?.title}
        message={dialog?.message}
        confirmText={dialog?.confirmText}
        cancelText={dialog?.cancelText}
        destructive={dialog?.destructive}
        onConfirm={() => close(true)}
        onCancel={() => close(false)}
      />
    </DialogContext.Provider>
  );
}
