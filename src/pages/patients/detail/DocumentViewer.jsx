import { useEffect, useState } from 'react';
import PhotoViewer from '../../../components/PhotoViewer';
import { Spinner } from '../../../components/ui';
import patientChartService from '../../../services/patientChartService';

/**
 * Full-screen view of an image document. The file is served only with the
 * bearer token, so it is fetched as a blob; the object URL is revoked on close.
 */
export default function DocumentViewer({ document, onClose, onError }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!document) return undefined;
    let objectUrl = null;
    let alive = true;
    patientChartService
      .documentUrl(document)
      .then(u => {
        objectUrl = u;
        if (alive) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(e => {
        if (!alive) return;
        onError?.(e.message || 'Could not open the document');
        onClose();
      });
    return () => {
      alive = false;
      setUrl(null);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [document, onClose, onError]);

  if (!document) return null;
  if (!url) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
        <Spinner label="Opening document…" className="text-white" />
      </div>
    );
  }
  return <PhotoViewer open name={document.name} uri={url} onClose={onClose} />;
}

/**
 * Opens a non-image document (PDF) in a new tab. The tab is opened before the
 * download starts, so the browser does not treat it as a pop-up.
 */
// eslint-disable-next-line react-refresh/only-export-components
export async function openDocumentInTab(document) {
  const tab = window.open('', '_blank');
  try {
    const url = await patientChartService.documentUrl(document);
    if (tab) tab.location.href = url;
    else window.location.assign(url);
    // The tab has loaded the file by then; free the blob.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}
