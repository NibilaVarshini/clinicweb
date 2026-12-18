import { useContext } from 'react';
import { DialogContext } from '../context/contexts';

export default function useConfirm() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useConfirm must be used inside DialogProvider');
  return ctx.confirm;
}
