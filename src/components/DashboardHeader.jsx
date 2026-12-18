import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from './ui';
import PhotoViewer from './PhotoViewer';
import PhotoInput from './PhotoInput';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { greeting, formatShortDate, todayISO } from '../utils/date';
import paths from '../routes/paths';

/**
 * Greeting header used on every role's dashboard.
 * `previewPhoto` opens the avatar full screen; otherwise the avatar opens Profile.
 */
export default function DashboardHeader({ subtitle, previewPhoto = false, actions }) {
  const navigate = useNavigate();
  const { user, saveProfile } = useAuth();
  const toast = useToast();
  const picker = useRef(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const first = user.name.replace(/^Dr\.?\s+/i, 'Dr. ').split(' ').slice(0, 2).join(' ');
  const photoUri = user.profileImage || user.profile_image || null;

  const openAvatar = () => (previewPhoto ? setPhotoOpen(true) : navigate(paths.profile));

  const changePhoto = async file => {
    try {
      await saveProfile({}, file);
      toast.success('Profile photo updated');
    } catch (e) {
      toast.error(e.message || 'Could not change the profile photo');
    }
  };

  return (
    <div className="mb-6 flex items-center gap-4">
      <button type="button" onClick={openAvatar} aria-label={previewPhoto ? 'View profile photo' : 'Open profile'} className="rounded-full">
        <Avatar name={user.name} uri={photoUri} size={56} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-muted">{formatShortDate(todayISO())}</p>
        <h1 className="truncate text-xl font-bold sm:text-2xl">
          {greeting()}, {first.startsWith('Dr.') ? first : first.split(' ')[0]}
        </h1>
        {subtitle ? <p className="text-sm text-ink-secondary">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      {previewPhoto ? (
        <>
          <PhotoViewer open={photoOpen} name={user.name} uri={photoUri} onClose={() => setPhotoOpen(false)} onEdit={() => picker.current?.click()} />
          <PhotoInput ref={picker} onPick={changePhoto} />
        </>
      ) : null}
    </div>
  );
}
