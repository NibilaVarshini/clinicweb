import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const trim = v => (typeof v === 'string' ? v.trim() : v);
const num = v => (v === '' || v == null ? undefined : Number(v));
const blank = v => v === '' || v == null;

/** Drops keys whose value is empty so the API applies its own defaults. */
function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => !blank(v)));
}

const toDate = v => (typeof v === 'string' ? v.slice(0, 10) : v ?? '');

function repairFromApi(r) {
  return {
    id: r.repair_id ?? r.id,
    date: toDate(r.repair_date),
    cost: Number(r.cost) || 0,
    vendor: r.vendor ?? '',
    note: r.note ?? '',
    expenseId: r.expense_id ?? null,
  };
}

function linkedExpenseFromApi(e) {
  return {
    id: e.expense_id ?? e.id,
    title: e.title ?? '',
    category: e.category ?? '',
    amount: Number(e.amount) || 0,
    date: toDate(e.expense_date),
    paymentMode: e.payment_mode ?? '',
  };
}

/** Backend asset row (snake_case) → the camelCase shape the admin screens use. */
export function fromApi(a) {
  if (!a || typeof a !== 'object') return a;
  return {
    id: a.asset_id ?? a.id,
    name: a.name ?? '',
    category: a.category ?? '',
    quantity: a.quantity ?? 1,
    location: a.location ?? '',
    purchaseDate: toDate(a.purchase_date),
    cost: Number(a.cost) || 0,
    status: a.status ?? 'Active',
    warrantyDate: toDate(a.warranty_until),
    maintenanceIntervalDays: a.maintenance_interval_days ?? null,
    nextMaintenance: toDate(a.next_maintenance_date),
    daysToMaintenance: a.days_to_maintenance ?? null,
    maintenanceDueSoon: !!a.maintenance_due_soon,
    linkedEquipmentId: a.linked_equipment_id ?? null,
    notes: a.notes ?? '',
    repairs: Array.isArray(a.repairs) ? a.repairs.map(repairFromApi) : [],
    linkedExpenses: Array.isArray(a.linked_expenses) ? a.linked_expenses.map(linkedExpenseFromApi) : [],
  };
}

export function statsFromApi(s = {}) {
  return {
    total: s.total ?? 0,
    active: s.active ?? 0,
    needsRepair: s.needs_repair ?? 0,
    maintenanceDueThisWeek: s.maintenance_due_this_week ?? 0,
  };
}

/** Form values → body for POST/PUT /assets. Empty optional fields are left out. */
export function toPayload(form) {
  return compact({
    name: trim(form.name),
    category: form.category,
    quantity: num(form.quantity),
    location: trim(form.location),
    cost: num(form.cost),
    status: form.status,
    purchase_date: trim(form.purchaseDate),
    warranty_until: trim(form.warrantyDate),
    maintenance_interval_days: num(form.maintenanceIntervalDays),
    next_maintenance_date: trim(form.nextMaintenance),
    linked_equipment_id: trim(form.linkedEquipmentId),
    notes: trim(form.notes),
  });
}

/** Repair form → body for POST /assets/:id/repairs. */
export function toRepairPayload({ date, cost, vendor, note, paymentMode, hasBill, markActive }) {
  return compact({
    repair_date: trim(date),
    cost: Number(cost) || 0,
    vendor: trim(vendor),
    note: trim(note),
    payment_mode: paymentMode,
    has_bill: hasBill,
    mark_active: markActive,
  });
}

const assetService = {
  /** Admin only. Returns { assets, stats, pagination }. */
  async list(params = {}) {
    const data = unwrap(await apiClient.get('/assets', { params: { limit: 100, ...params } })) || {};
    return {
      assets: (data.assets || []).map(fromApi),
      stats: statsFromApi(data.stats),
      pagination: data.pagination || null,
    };
  },

  /** The asset with its repairs (newest first) and linked expenses. */
  async get(id) {
    return fromApi(unwrap(await apiClient.get(`/assets/${id}`)));
  },

  async create(form) {
    return fromApi(unwrap(await apiClient.post('/assets', toPayload(form))));
  },

  async update(id, form) {
    return fromApi(unwrap(await apiClient.put(`/assets/${id}`, toPayload(form))));
  },

  async setStatus(id, status) {
    return fromApi(unwrap(await apiClient.patch(`/assets/${id}/status`, { status })));
  },

  /** Sets the next maintenance date to today + the asset's interval. */
  async markMaintenanceDone(id) {
    return fromApi(unwrap(await apiClient.post(`/assets/${id}/maintenance-done`)));
  },

  /** Logs a repair; the server also records a linked Maintenance expense when cost > 0. */
  async addRepair(id, repair) {
    const data = unwrap(await apiClient.post(`/assets/${id}/repairs`, toRepairPayload(repair))) || {};
    return {
      asset: fromApi(data.asset),
      repair: data.repair ? repairFromApi(data.repair) : null,
      expense: data.expense || null,
    };
  },
};

export default assetService;
