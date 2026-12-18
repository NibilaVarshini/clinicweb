import { ShieldX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/ui';
import useAuth from '../hooks/useAuth';
import { homePath } from '../routes/access';

export default function Forbidden() {
  const navigate = useNavigate();
  const { user } = useAuth();
  return (
    <EmptyState
      icon={ShieldX}
      title="Not available for your role"
      message="Your account does not have access to this page."
      actionLabel="Go to my home page"
      onAction={() => navigate(homePath(user))}
    />
  );
}
