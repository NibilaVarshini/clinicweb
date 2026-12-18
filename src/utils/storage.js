// Browser storage with the same async API as the mobile app's AsyncStorage wrapper.
const PREFIX = '@physioclinic:';

export async function getItem(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function setItem(key, value) {
  window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export async function removeItem(key) {
  window.localStorage.removeItem(PREFIX + key);
}

/** Removes every key that starts with one of `prefixes` (without the app prefix). */
export async function removeByPrefix(prefixes) {
  const doomed = Object.keys(window.localStorage).filter(key =>
    prefixes.some(prefix => key.startsWith(PREFIX + prefix)),
  );
  doomed.forEach(key => window.localStorage.removeItem(key));
  return doomed.length;
}

export const STORAGE_KEYS = {
  SESSION: 'session',
};
