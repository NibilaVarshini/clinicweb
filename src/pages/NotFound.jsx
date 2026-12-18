import { Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/ui';
import paths from '../routes/paths';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      message="The page you were looking for does not exist."
      actionLabel="Go to dashboard"
      onAction={() => navigate(paths.dashboard)}
    />
  );
}
