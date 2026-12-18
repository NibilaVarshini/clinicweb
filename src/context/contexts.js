import { createContext } from 'react';

// Context objects live apart from their providers so React Fast Refresh works.
export const AuthContext = createContext(null);
export const ToastContext = createContext(null);
export const DialogContext = createContext(null);
