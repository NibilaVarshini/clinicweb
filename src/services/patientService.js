import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const ENDPOINT = '/patients';

const trim = v => (typeof v === 'string' ? v.trim() : v);

/** Form values → body for POST /patients. Sends only the fields the API accepts. */
export function toCreatePayload(form) {
  return {
    full_name: trim(form.name),
    email: trim(form.email || '').toLowerCase(),
    phone: trim(form.phone),
    date_of_birth: form.dob,
    gender: form.gender,
    blood_group: form.bloodGroup,
    address: trim(form.address),
    emergency_contact_name: trim(form.emergencyName),
    emergency_contact_phone: trim(form.emergencyPhone),
  };
}

/** Form values → body for PUT /patients/:id. The API forbids changing the email. */
export function toUpdatePayload(form) {
  const { email, ...rest } = toCreatePayload(form);
  return rest;
}

const isoDate = v => (typeof v === 'string' ? v.slice(0, 10) : v || '');

/** Backend patient row (snake_case) → the camelCase shape the screens use. */
export function fromApi(row) {
  if (!row || typeof row !== 'object') return row;
  return {
    ...row,
    id: row.patient_id ?? row.id,
    userId: row.user_id ?? row.userId,
    patientCode: row.patient_code ?? row.patientCode ?? '',
    name: row.full_name ?? row.name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    gender: row.gender ?? '',
    dob: isoDate(row.date_of_birth ?? row.dob),
    bloodGroup: row.blood_group ?? row.bloodGroup ?? '',
    address: row.address ?? '',
    emergencyContact: row.emergencyContact ?? {
      name: row.emergency_contact_name ?? '',
      phone: row.emergency_contact_phone ?? '',
    },
    status: row.account_status ?? row.status,
    registeredOn: isoDate(row.registered_at ?? row.created_at ?? row.registeredOn),
    profileImage: row.profile_image ?? row.profileImage,
    allergies: row.allergies ?? [],
    medicalHistory: row.medical_history ?? row.medicalHistory ?? [],
  };
}

/** GET /patients returns { patients, pagination }. */
const asList = data => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.patients)) return data.patients;
  return [];
};

const patientService = {
  async list(params = {}) {
    return asList(unwrap(await apiClient.get(ENDPOINT, { params }))).map(fromApi);
  },

  /** One page with the total over the same filters: { patients, total }. `params`: search, page, limit (max 100), sort. */
  async listPage(params = {}) {
    const data = unwrap(await apiClient.get(ENDPOINT, { params }));
    const patients = asList(data).map(fromApi);
    return { patients, total: Number(data?.pagination?.total ?? patients.length) };
  },

  async get(id) {
    return fromApi(unwrap(await apiClient.get(`${ENDPOINT}/${id}`)));
  },

  /** The signed-in patient's own record (GET /patients/me; the server takes the patient from the token). */
  async getMe() {
    return fromApi(unwrap(await apiClient.get(`${ENDPOINT}/me`)));
  },

  async update(id, form) {
    return fromApi(unwrap(await apiClient.put(`${ENDPOINT}/${id}`, toUpdatePayload(form))));
  },

  async search(query) {
    return patientService.list({ search: query.trim() });
  },

  async listByDoctor(doctorId) {
    return patientService.list({ doctorId });
  },

  /**
   * Staff registration. The server creates the login account, assigns
   * patient_code, and, when no password is sent, returns a one-time
   * temporary password.
   */
  async register(form) {
    const data = unwrap(await apiClient.post(ENDPOINT, toCreatePayload(form))) || {};
    const patient = fromApi({ ...(data.user || {}), ...(data.patient_profile || {}) });
    return {
      ...patient,
      temporaryPassword: data.temporary_password || null,
      temporaryPasswordNote: data.note || '',
    };
  },
};

export default patientService;
