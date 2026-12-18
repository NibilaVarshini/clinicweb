import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const trim = v => (typeof v === 'string' ? v.trim() : v);
const blank = v => v === '' || v == null;

/** Drops keys whose value is empty so the API applies its own defaults. */
function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => !blank(v)));
}

/** Backend expense row (snake_case) → the camelCase shape the admin screens use. */
export function fromApi(e) {
  if (!e || typeof e !== 'object') return e;
  return {
    id: e.expense_id ?? e.id,
    title: e.title ?? '',
    category: e.category ?? '',
    amount: Number(e.amount) || 0,
    recurring: !!e.is_recurring,
    date: typeof e.expense_date === 'string' ? e.expense_date.slice(0, 10) : '',
    paymentMode: e.payment_mode ?? '',
    assetId: e.asset_id ?? null,
    billPhoto: !!e.has_bill,
    note: e.note ?? '',
  };
}

export function statsFromApi(s = {}) {
  return {
    total: s.total ?? 0,
    monthTotal: Number(s.month_total) || 0,
    recurring: s.recurring ?? 0,
    oneTime: s.one_time ?? 0,
  };
}

/** Form values → body for POST/PUT /expenses. Empty optional fields are left out. */
export function toPayload(form) {
  return compact({
    title: trim(form.title),
    category: form.category,
    amount: blank(form.amount) ? undefined : Number(form.amount),
    payment_mode: form.paymentMode,
    is_recurring: form.recurring == null ? undefined : !!form.recurring,
    has_bill: form.billPhoto == null ? undefined : !!form.billPhoto,
    expense_date: trim(form.date),
    asset_id: form.assetId,
    note: trim(form.note),
  });
}

const expenseService = {
  /** Admin only. Newest first. Returns { expenses, stats, pagination }. */
  async list(params = {}) {
    const data = unwrap(await apiClient.get('/expenses', { params: { limit: 100, ...params } })) || {};
    return {
      expenses: (data.expenses || []).map(fromApi),
      stats: statsFromApi(data.stats),
      pagination: data.pagination || null,
    };
  },

  async get(id) {
    return fromApi(unwrap(await apiClient.get(`/expenses/${id}`)));
  },

  async create(form) {
    return fromApi(unwrap(await apiClient.post('/expenses', toPayload(form))));
  },

  async update(id, form) {
    return fromApi(unwrap(await apiClient.put(`/expenses/${id}`, toPayload(form))));
  },

  /** Refused by the server (409) for an expense created by an asset repair. */
  async remove(id) {
    return unwrap(await apiClient.delete(`/expenses/${id}`));
  },
};

export default expenseService;
