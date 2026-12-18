import { useMemo } from 'react';
import useAsync from './useAsync';
import patientService from '../services/patientService';
import doctorService from '../services/doctorService';

const toMap = list => (list || []).reduce((m, x) => ({ ...m, [x.id]: x }), {});

/**
 * Loads patients and doctors once per focus and returns id → record maps,
 * so cards can show names for appointments, prescriptions, etc.
 * Pass { patients: false } for roles that may not list all patients.
 */
export default function useLookups({ patients = true, doctors = true } = {}) {
  const { data, loading } = useAsync(
    async () => {
      const [p, d] = await Promise.all([
        patients ? patientService.list() : Promise.resolve([]),
        doctors ? doctorService.list() : Promise.resolve([]),
      ]);
      return { patients: p, doctors: d };
    },
    [patients, doctors],
  );

  return useMemo(
    () => ({
      loading,
      patientList: data?.patients || [],
      doctorList: data?.doctors || [],
      patientsById: toMap(data?.patients),
      doctorsById: toMap(data?.doctors),
    }),
    [data, loading],
  );
}
