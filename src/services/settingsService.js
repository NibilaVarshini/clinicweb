// Clinic print template and billing defaults (GET/PUT /settings/print-template).
import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import { templateFromApi } from './receptionistPaymentService';

const toApi = t => {
  const body = {};
  const map = {
    clinicName: 'clinic_name',
    tagline: 'tagline',
    address: 'address',
    phone: 'phone',
    email: 'email',
    registration: 'registration',
    gstin: 'gstin',
    footerNote: 'footer_note',
    gstRate: 'gst_rate',
    registrationFee: 'registration_fee',
  };
  Object.entries(map).forEach(([key, apiKey]) => {
    if (t[key] === undefined) return;
    body[apiKey] = key === 'gstRate' || key === 'registrationFee' ? Number(t[key]) : String(t[key] ?? '').trim();
  });
  return body;
};

const settingsService = {
  /** camelCase template: clinicName, tagline, address, phone, email, registration, gstin, footerNote, gstRate, registrationFee. */
  async getPrintTemplate() {
    return templateFromApi(unwrap(await apiClient.get('/settings/print-template')));
  },
  async savePrintTemplate(changes) {
    return templateFromApi(unwrap(await apiClient.put('/settings/print-template', toApi(changes))));
  },
};

export default settingsService;
