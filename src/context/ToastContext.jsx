import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Toast from '../components/ui/Toast';
import { ToastContext } from './contexts';


export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const hide = useCallback(() => setToast(null), []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = useCallback(
    (message, type = 'success', duration = 2600) => {
      clearTimeout(timer.current);
      setToast({ message, type, key: Date.now() });
      timer.current = setTimeout(hide, duration);
    },
    [hide],
  );

  const value = useMemo(
    () => ({
      show,
      success: msg => show(msg, 'success'),
      error: msg => show(msg, 'error', 4000),
      info: msg => show(msg, 'info'),
      hide,
    }),
    [show, hide],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? <Toast key={toast.key} message={toast.message} type={toast.type} onClose={hide} /> : null}
    </ToastContext.Provider>
  );
}
