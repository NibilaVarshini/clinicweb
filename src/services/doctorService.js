import apiClient from './apiClient';
import createCrudService, { unwrap } from './createCrudService';
import { scheduleFromApi, scheduleToApi } from '../utils/schedule';

const trim = v => (typeof v === 'string' ? v.trim() : v);

/** Form values → body for POST /admin/doctors. Sends only the fields the API accepts. */
export function toCreatePayload(form) {
  return {
    full_name: trim(form.name),
    email: trim(form.email || '').toLowerCase(),
    phone: trim(form.phone),
    specialization: trim(form.specialization),
    qualification: trim(form.qualification),
    experience_years: Number(form.experienceYears),
    registration_number: trim(form.registrationNumber),
    consultation_fee: Number(form.consultationFee),
  };
}

/**
 * Backend doctor row (snake_case) → the camelCase shape the screens use.
 * The API has no schedule, rating or live availability yet, so those get
 * empty defaults the cards can render.
 */
export function fromApi(row) {
  if (!row || typeof row !== 'object') return row;
  return {
    ...row,
    id: row.doctor_id ?? row.id,
    userId: row.user_id ?? row.userId,
    name: row.full_name ?? row.name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    specialization: row.specialization ?? '',
    qualification: row.qualification ?? '',
    experienceYears: row.experience_years ?? row.experienceYears ?? 0,
    registrationNumber: row.registration_number ?? row.registrationNumber ?? '',
    consultationFee: row.consultation_fee ?? row.consultationFee ?? 0,
    profileImage: row.profile_image ?? row.profileImage,
    // GET /doctors returns active doctors only.
    status: row.status ?? (row.is_active === false ? 'inactive' : 'active'),
    availability: row.availability ?? 'active',
    rating: row.rating ?? '–',
    workingDays: row.workingDays ?? [],
    startTime: row.startTime ?? '',
    endTime: row.endTime ?? '',
    slotMinutes: row.slotMinutes ?? '',
  };
}

/** GET /doctors returns { doctors }. */
const asList = data => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.doctors)) return data.doctors;
  return [];
};

const doctorService = {
  async list(params = {}) {
    return asList(unwrap(await apiClient.get('/doctors', { params }))).map(fromApi);
  },

  /** Admins get the full record (email, phone, registration no.); other roles the public profile. */
  async get(id) {
    return fromApi(unwrap(await apiClient.get(`/doctors/${id}`)));
  },

  /** Admin only. Sends the full form; the API accepts a partial body too. */
  async update(id, form) {
    return fromApi(unwrap(await apiClient.put(`/doctors/${id}`, toCreatePayload(form))));
  },

  /** Weekly schedule as 7 days (0 = Sun) of { shifts, breaks }. */
  async getSchedule(id) {
    const data = unwrap(await apiClient.get(`/doctors/${id}/availability`)) || {};
    return scheduleFromApi(data.availability);
  },

  /** Admin only. Replaces the whole week on the server. */
  async saveSchedule(id, week) {
    const data = unwrap(await apiClient.put(`/doctors/${id}/availability`, { availability: scheduleToApi(week) })) || {};
    return scheduleFromApi(data.availability);
  },

  /**
   * Admin creates a doctor login account. The server always generates a
   * temporary password and returns it once.
   */
  async register(form) {
    const data = unwrap(await apiClient.post('/admin/doctors', toCreatePayload(form))) || {};
    const doctor = fromApi(data.doctor || { ...(data.user || {}), ...(data.doctor_profile || {}) });
    return {
      ...doctor,
      temporaryPassword: data.temporary_password || null,
      temporaryPasswordNote: data.note || '',
    };
  },
};

export const receptionistService = createCrudService('/receptionists');

export default doctorService;
