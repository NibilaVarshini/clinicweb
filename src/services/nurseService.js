import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const ENDPOINT = '/nurses';
const trim = v => (typeof v === 'string' ? v.trim() : v);
const isoDate = v => (typeof v === 'string' ? v.slice(0, 10) : '');

/** Backend nurse ({ nurse_id, full_name, …, shift, joined_on }) → the shape the screens use. */
export function fromApi(row) {
  if (!row || typeof row !== 'object') return row;
  return {
    id: String(row.nurse_id ?? row.id ?? ''),
    userId: row.user_id ?? null,
    name: row.full_name ?? row.name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    shift: row.shift ?? '',
    joinedOn: isoDate(row.joined_on),
    active: row.is_active !== false,
  };
}

/** Add-nurse form → body for POST /admin/nurses (the server generates the password). */
export function toCreatePayload(form) {
  const body = {
    full_name: trim(form.name),
    email: trim(form.email || '').toLowerCase(),
    phone: trim(form.phone),
  };
  if (trim(form.shift)) body.shift = trim(form.shift);
  if (trim(form.joinedOn)) body.joined_on = trim(form.joinedOn);
  return body;
}

/** GET /nurses returns { nurses, pagination }. */
const asList = data => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.nurses)) return data.nurses;
  return [];
};

/** Nurse accounts. Admin only (the server checks). */
const nurseService = {
  async list(params = {}) {
    return asList(unwrap(await apiClient.get(ENDPOINT, { params: { limit: 100, ...params } }))).map(fromApi);
  },

  /** Creates the login account. The temporary password is returned once. */
  async register(form) {
    const data = unwrap(await apiClient.post('/admin/nurses', toCreatePayload(form))) || {};
    return {
      ...fromApi(data.nurse || {}),
      temporaryPassword: data.temporary_password || null,
      temporaryPasswordNote: data.note || '',
    };
  },

  async setActive(id, active) {
    return fromApi(unwrap(await apiClient.patch(`${ENDPOINT}/${id}/status`, { is_active: !!active })));
  },
};

export default nurseService;
