// After a new deploy, a tab still running the old build asks for page files
// (hashed chunks) that no longer exist. A full reload fetches the new build.

const RELOAD_KEY = 'chunk-reload-at';
const MIN_GAP_MS = 10000;

/** True for the errors browsers raise when a lazily loaded module cannot be fetched. */
export const isChunkLoadError = error =>
  /dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically imported module/i.test(
    String(error?.message || error || ''),
  );

/**
 * Reloads the page to pick up the new build, at most once every 10 seconds so a
 * chunk that is really missing cannot cause a reload loop. Returns true when it reloads.
 */
export function reloadForNewBuild() {
  let last = 0;
  try {
    last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
  } catch {
    // Storage blocked: still allow one reload.
  }
  if (Date.now() - last < MIN_GAP_MS) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Ignore: worst case the guard does not hold across the reload.
  }
  window.location.reload();
  return true;
}
