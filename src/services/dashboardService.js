// Aggregates for the role dashboards. With the backend connected these become
// single calls (e.g. GET /dashboard/admin) instead of client-side aggregation.
import appointmentService from './appointmentService';
import patientService from './patientService';
import doctorService, { receptionistService } from './doctorService';
import consultationService from './consultationService';
import prescriptionService from './prescriptionService';
import treatmentService from './treatmentService';
import { todayISO, toISODate, parseISODate, monthLabel } from '../utils/date';

const countBy = (list, status) => list.filter(a => a.status === status).length;

function weeklyCounts(appointments) {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = toISODate(d);
    days.push({
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()],
      value: appointments.filter(a => a.date === iso && a.status !== 'cancelled').length,
    });
  }
  return days;
}

function monthlyRevenue(appointments) {
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: monthLabel(d.getMonth()), value: 0 });
  }
  appointments
    .filter(a => a.status === 'completed' && a.date)
    .forEach(a => {
      const d = parseISODate(a.date);
      const m = months.find(x => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.value += Number(a.fee) || 0;
    });
  return months.map(m => ({ label: m.label, value: m.value }));
}

export async function getAdminDashboard() {
  const [appointments, patients, doctors, receptionists] = await Promise.all([
    appointmentService.listAll(),
    patientService.list(),
    doctorService.list(),
    receptionistService.list(),
  ]);
  const today = todayISO();
  const todays = appointments.filter(a => a.date === today);
  const revenue = monthlyRevenue(appointments);
  return {
    stats: {
      patients: patients.length,
      doctors: doctors.length,
      receptionists: receptionists.length,
      todayAppointments: todays.length,
      completed: countBy(appointments, 'completed'),
      pending: countBy(appointments, 'pending'),
      monthlyRevenue: revenue[revenue.length - 1].value,
    },
    weekly: weeklyCounts(appointments),
    revenue,
    statusBreakdown: ['confirmed', 'waiting', 'pending', 'completed', 'cancelled'].map(s => ({
      status: s,
      value: countBy(appointments, s),
    })),
    recentAppointments: [...appointments].reverse().slice(0, 5),
    todayAppointmentsList: todays.slice(0, 8),
    recentPatients: [...patients]
      .sort((x, y) => (y.registeredOn || '').localeCompare(x.registeredOn || ''))
      .slice(0, 5),
    patients,
    doctors,
  };
}

export async function getDoctorDashboard(doctorId) {
  const [appointments, patients, consultations] = await Promise.all([
    appointmentService.listMine(),
    patientService.list(),
    consultationService.listByDoctor(doctorId),
  ]);
  const today = todayISO();
  const todays = appointments.filter(a => a.date === today && a.status !== 'cancelled');
  const upcoming = appointments.filter(a => a.date > today && a.status !== 'cancelled');
  const patientIds = new Set(appointments.map(a => a.patientId));
  return {
    stats: {
      today: todays.length,
      upcoming: upcoming.length,
      patients: patientIds.size,
      completed: consultations.length,
      pending: todays.filter(a => a.status !== 'completed').length,
    },
    todays,
    upcoming: upcoming.slice(0, 5),
    weekly: weeklyCounts(appointments),
    patients,
  };
}

export async function getReceptionistDashboard() {
  const [appointments, patients, doctors] = await Promise.all([
    appointmentService.listAll(),
    patientService.list(),
    doctorService.list(),
  ]);
  const todays = appointments.filter(a => a.date === todayISO());
  return {
    stats: {
      today: todays.length,
      waiting: countBy(todays, 'waiting'),
      confirmed: countBy(todays, 'confirmed'),
      completed: countBy(todays, 'completed'),
      cancelled: countBy(todays, 'cancelled'),
      availableDoctors: doctors.filter(d => d.status === 'active' && d.availability === 'available').length,
    },
    todays,
    doctors: doctors.filter(d => d.status === 'active'),
    patients,
  };
}

/** Settled value of a promise, or `fallback` when it failed. */
const valueOr = (result, fallback) => (result.status === 'fulfilled' ? result.value : fallback);

export async function getPatientDashboard(patientId) {
  // Appointments come from the patient's own token-scoped list. The other
  // sections must not blank the screen if one of their calls fails.
  const [appointments, doctors, ...rest] = await Promise.all([
    appointmentService.listMine({ period: 'upcoming' }),
    doctorService.list().catch(() => []),
    ...[
      () => consultationService.listByPatient(patientId),
      () => prescriptionService.listByPatient(patientId),
      // The server returns only the signed-in patient's own plans.
      () => treatmentService.listMine(),
    ].map(load => Promise.allSettled([load()]).then(([r]) => r)),
  ]);
  const [consultations, prescriptions, plans] = rest.map(r => valueOr(r, []));
  const upcoming = appointments.filter(a => !['cancelled', 'completed', 'no_show'].includes(a.status));
  const activePlan = plans.find(p => p.status === 'active') || null;
  return {
    upcoming,
    nextAppointment: upcoming[0] || null,
    lastConsultation: consultations[0] || null,
    recentPrescription: prescriptions[0] || null,
    activePlan,
    nextFollowUp: activePlan?.nextFollowUp || upcoming[0]?.date || null,
    doctors,
  };
}
