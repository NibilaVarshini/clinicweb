import axios from 'axios';
import { API_BASE_URL, API_TIMEOUT } from '../config/config';

// Single axios instance for the backend.
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

let authToken = null;
let onUnauthorized = null;
let refreshHandler = null;
let refreshing = null;

/** Called by AuthContext whenever the session changes. */
export function setAuthToken(token) {
  authToken = token;
}

/** The current access token, for requests made outside axios (e.g. an <Image> source). */
export function getAuthToken() {
  return authToken;
}

// With a relative base URL ('/api/v1') the API shares the page's origin.
const API_ORIGIN = (API_BASE_URL.match(/^https?:\/\/[^/]+/) || [''])[0];

/** Turns an API path such as /api/v1/patients/12/documents/5/file into a full URL. */
export function absoluteUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** AuthContext registers a logout callback for 401 responses. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/**
 * AuthContext registers a function that swaps the refresh token for a new
 * access token. It resolves true on success, false otherwise.
 */
export function setRefreshHandler(handler) {
  refreshHandler = handler;
}

/** One refresh at a time: parallel 401s wait for the same attempt. */
function refreshOnce() {
  if (!refreshing) {
    refreshing = Promise.resolve()
      .then(() => refreshHandler())
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

const serverLabel = /^https?:/.test(API_BASE_URL)
  ? API_BASE_URL.replace(/^https?:\/\//, '').split('/')[0]
  : 'the local API proxy';

/** Turns a FastAPI / generic error body into one readable sentence. */
export function errorMessage(error) {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return `Cannot reach the server at ${serverLabel}. Is the API running?`;
  }
  const body = error.response.data || {};
  const { detail } = body;
  if (Array.isArray(detail)) {
    // FastAPI 422: [{ loc: ['body', 'email'], msg: '...' }, ...]
    return detail
      .map(d => {
        const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : null;
        return field && field !== 'body' ? `${field}: ${d.msg}` : d.msg;
      })
      .filter(Boolean)
      .join('\n');
  }
  if (typeof detail === 'string') return detail;
  if (Array.isArray(body.errors) && body.errors.length) {
    // Express/Joi: { message, errors: [{ field, message }, ...] }
    return body.errors
      .map(e => (typeof e === 'string' ? e : e?.message))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof body.message === 'string') return body.message;
  if (typeof body.error === 'string') return body.error;
  return error.message || 'Something went wrong';
}

const AUTH_CALL = /^\/?auth\/(login|register|refresh-token|forgot-password|verify-otp|reset-password|logout)\b/;

/** Exported for tests. */
export const isSignInCall = url => AUTH_CALL.test(url || '');

/**
 * multipart/form-data upload of one file (field "file") plus text fields.
 * `file` is a browser File (from <input type="file">).
 */
export function postFile(url, file, fields = {}) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') form.append(key, String(value));
  });
  form.append('file', file, file.name || 'upload');
  // The browser sets the multipart boundary; drop the JSON default header.
  return apiClient.post(url, form, {
    headers: { 'Content-Type': undefined },
    timeout: Math.max(API_TIMEOUT, 60000),
  });
}

/** Fetches a file that needs the bearer token and returns an object URL for <img>/<a>. */
export async function fetchBlobUrl(path) {
  const res = await apiClient.get(absoluteUrl(path), { responseType: 'blob' });
  return URL.createObjectURL(res.data);
}

apiClient.interceptors.request.use(config => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  response => response,
  async error => {
    const status = error.response?.status;
    const config = error.config;
    // A 401 from a sign-in call (wrong password, bad reset code) is not an
    // expired session, so it must not log the user out. Signed-in calls under
    // /auth (/auth/me, /auth/me/photo) do refresh like any other request.
    const isAuthCall = AUTH_CALL.test(config?.url || '');
    if (status === 401 && !isAuthCall) {
      // The access token is short-lived: refresh it once and retry the request.
      if (config && !config._retried && refreshHandler && (await refreshOnce())) {
        config._retried = true;
        return apiClient(config);
      }
      if (onUnauthorized) onUnauthorized();
    }
    const wrapped = new Error(errorMessage(error));
    wrapped.status = status;
    return Promise.reject(wrapped);
  },
);

export default apiClient;
