import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const priceOf = v => (v === null || v === undefined || v === '' ? null : Number(v));

/** Catalogue row → { id, name, type, category, price, active }. `price` is null when not set. */
export function fromApi(row) {
  return {
    id: String(row.medicine_id ?? row.id),
    name: row.medicine_name || row.name || '',
    type: row.medicine_type || '',
    category: row.category || '',
    price: priceOf(row.price),
    active: row.is_active !== false,
  };
}

const rowsOf = data => (Array.isArray(data?.medicines) ? data.medicines : Array.isArray(data) ? data : []);

const medicineService = {
  /** Active catalogue medicines whose name matches (Admin, Doctor, Receptionist). */
  async search(query, limit = 20) {
    const data = unwrap(await apiClient.get('/medicines', { params: { search: query.trim(), limit } })) || {};
    return rowsOf(data).map(fromApi);
  },

  /** Catalogue page for the admin price list. */
  async list({ search = '', limit = 100, page = 1, includeInactive = false } = {}) {
    const params = { limit, page };
    if (search.trim()) params.search = search.trim();
    if (includeInactive) params.include_inactive = true;
    const data = unwrap(await apiClient.get('/medicines', { params })) || {};
    return { medicines: rowsOf(data).map(fromApi), pagination: data.pagination || null };
  },

  /** Admin: set (or clear, with null) a medicine's catalogue price. */
  async setPrice(id, price) {
    return fromApi(unwrap(await apiClient.put(`/medicines/${id}`, { price: priceOf(price) })));
  },
};

export default medicineService;
