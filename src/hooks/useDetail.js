import { useParams } from 'react-router-dom';
import useAsync from './useAsync';

/** Loads one record for a detail page from the URL's :id. */
export default function useDetail(loader, param = 'id') {
  const id = useParams()[param];
  const state = useAsync(() => loader(id), [id]);
  return { ...state, id };
}
