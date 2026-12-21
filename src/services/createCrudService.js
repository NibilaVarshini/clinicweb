import apiClient from './apiClient';

/**
 * One record without the backend's { success, message, data } envelope.
 * Use it for single-record responses that carry their own `items` (e.g. a bill),
 * which `unwrap` would otherwise mistake for a list.
 */
export function unwrapRecord(response) {
  const body = response?.data;
  return body && typeof body === 'object' && 'success' in body && 'data' in body ? body.data : body;
}

/**
 * Response body without the backend's { success, message, data } envelope.
 * List endpoints may also return { items | rows | results: [...] }.
 */
export function unwrap(response) {
  const data = unwrapRecord(response);
  if (data && !Array.isArray(data) && typeof data === 'object') {
    const list = data.items || data.rows || data.results;
    if (Array.isArray(list)) return list;
  }
  return data;
}

const asList = data => (Array.isArray(data) ? data : []);

/** Builds list/get/create/update/remove for one REST resource. */
export default function createCrudService(endpoint) {
  return {
    async list(params = {}) {
      return asList(unwrap(await apiClient.get(endpoint, { params })));
    },
    async get(id) {
      return unwrap(await apiClient.get(`${endpoint}/${id}`));
    },
    async create(record) {
      return unwrap(await apiClient.post(endpoint, record));
    },
    async update(id, changes) {
      return unwrap(await apiClient.patch(`${endpoint}/${id}`, changes));
    },
    async remove(id) {
      await apiClient.delete(`${endpoint}/${id}`);
      return true;
    },
  };
}
