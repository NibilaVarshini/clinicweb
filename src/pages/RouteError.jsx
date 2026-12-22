import { RefreshCw } from 'lucide-react';
import { useRouteError } from 'react-router-dom';
import { EmptyState } from '../components/ui';
import { isChunkLoadError } from '../utils/chunkReload';

/** Shown instead of React Router's default crash screen when a page fails to load or render. */
export default function RouteError() {
  const error = useRouteError();
  const newBuild = isChunkLoadError(error);
  return (
    <div className="flex min-h-screen items-center justify-center">
      <EmptyState
        icon={RefreshCw}
        variant={newBuild ? 'empty' : 'error'}
        title={newBuild ? 'A new version of the app is available' : 'Something went wrong'}
        message={newBuild ? 'Reload the page to continue.' : error?.message || 'The page could not be shown.'}
        actionLabel="Reload"
        onAction={() => window.location.reload()}
      />
    </div>
  );
}
