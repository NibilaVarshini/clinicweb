// Central app configuration.

// Backend base URL. In development, Vite proxies /api to the local server
// (see vite.config.js), so the default needs no CORS setup.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const API_TIMEOUT = 15000;

export const CLINIC = {
  name: 'PhysioCare Clinic',
  tagline: 'Move better. Heal faster.',
  phone: '+91 80 4567 8900',
  email: 'care@physiocare.in',
  address: '12, 4th Cross, Indiranagar, Bengaluru 560038',
  registrationFee: 300,
  gstRate: 0.18,
};
