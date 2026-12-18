import apiClient from './apiClient';
import { unwrap } from './createCrudService';

/** Catalogue row → { id, name, type, category }. */
export function fromApi(row) {
  return {
    id: String(row.medicine_id ?? row.id),
    name: row.medicine_name || row.name || '',
    type: row.medicine_type || '',
    category: row.category || '',
  };
}

const medicineService = {
  /** Active catalogue medicines whose name matches (Admin, Doctor). */
  async search(query, limit = 20) {
    const data = unwrap(await apiClient.get('/medicines', { params: { search: query.trim(), limit } })) || {};
    const rows = Array.isArray(data.medicines) ? data.medicines : Array.isArray(data) ? data : [];
    return rows.map(fromApi);
  },
};

export default medicineService;
