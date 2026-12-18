// Patient chart: assessment, re-evaluations, follow-ups, notes, documents,
// allergies and medical history (GET /patients/:id/chart and friends).
//
// The screens use the camelCase assessment shape in utils/patientAssessment.js;
// the API uses snake_case. The mappers below are the only place that knows both.
import apiClient, { fetchBlobUrl, postFile } from './apiClient';
import { unwrap } from './createCrudService';
import { fromApi as patientFromApi } from './patientService';
import { EMPTY_ASSESSMENT } from '../utils/patientAssessment';

const path = patientId => `/patients/${patientId}`;

const clone = value => JSON.parse(JSON.stringify(value));
const str = v => (v === null || v === undefined ? '' : String(v));
const blankToNull = v => (typeof v === 'string' && v.trim() === '' ? null : v);

/** '' or null -> null; numeric text -> number; anything else is sent as typed so the API explains the error. */
export function toNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  const text = String(value).trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isNaN(n) ? text : n;
}

// App key -> API key, per section. Keys not listed are the same in both.
const SECTION_KEYS = {
  observation: { limbLength: 'limb_length' },
  testing: { limbLength: 'limb_length', endFeel: 'end_feel' },
};

const invert = map => Object.fromEntries(Object.entries(map || {}).map(([a, b]) => [b, a]));

/** Text section: app keys of EMPTY_ASSESSMENT[section] -> API keys. */
function sectionToApi(section, values = {}) {
  const keys = SECTION_KEYS[section] || {};
  return Object.fromEntries(
    Object.keys(EMPTY_ASSESSMENT[section]).map(key => [keys[key] || key, str(values[key]).trim()]),
  );
}

function sectionFromApi(section, values = {}) {
  const keys = invert(SECTION_KEYS[section]);
  const out = clone(EMPTY_ASSESSMENT[section]);
  Object.entries(values || {}).forEach(([key, value]) => {
    const appKey = keys[key] || key;
    if (appKey in out) out[appKey] = str(value);
  });
  return out;
}

/** API assessment data -> the app's assessment shape (every value a string, as the forms expect). */
export function assessmentFromApi(data = {}) {
  const d = data || {};
  const treatment = d.treatment || {};
  const days = Array.isArray(treatment.days) ? [...treatment.days].sort((a, b) => a.day - b.day) : [];
  return {
    ...clone(EMPTY_ASSESSMENT),
    contact2: str(d.mobile_2),
    occupation: str(d.occupation),
    height: str(d.height_cm),
    weight: str(d.weight_kg),
    complaints: str(d.complaints),
    pain: { ...sectionFromApi('pain', d.pain), vas: str(d.pain?.vas) },
    history: sectionFromApi('history', d.history),
    observation: sectionFromApi('observation', d.observation),
    palpation: sectionFromApi('palpation', d.palpation),
    testing: sectionFromApi('testing', d.testing),
    diagnosis: str(d.diagnosis),
    problemList: str(d.problem_list),
    treatment: {
      goalType: treatment.goal_type || '',
      shortTerm: str(treatment.short_term_goal),
      longTerm: str(treatment.long_term_goal),
      plan: str(treatment.plan),
      selectedDays: days.map(day => String(day.day)),
      dayNotes: Object.fromEntries(days.map(day => [String(day.day), str(day.treatment)])),
    },
  };
}

function treatmentToApi(treatment = {}) {
  const selected = [...new Set((treatment.selectedDays || []).map(Number))]
    .filter(n => Number.isInteger(n) && n > 0)
    .sort((a, b) => a - b);
  return {
    goal_type: treatment.goalType || null,
    short_term_goal: str(treatment.shortTerm).trim(),
    long_term_goal: str(treatment.longTerm).trim(),
    plan: str(treatment.plan).trim(),
    days: selected.map(day => ({ day, treatment: str(treatment.dayNotes?.[String(day)]).trim() })),
  };
}

/**
 * Body for PUT /patients/:id/assessment from one of the screen's forms. Each
 * form sends whole sections: the API replaces a section that is sent, so a
 * field cleared in the form is cleared on the server too.
 */
export function sectionPayload(kind, a) {
  switch (kind) {
    case 'contact':
      return {
        mobile_2: blankToNull(str(a.contact2).trim()),
        occupation: str(a.occupation).trim(),
        height_cm: toNumber(a.height),
        weight_kg: toNumber(a.weight),
      };
    case 'complaints':
      return {
        complaints: str(a.complaints).trim(),
        pain: { ...sectionToApi('pain', a.pain), vas: toNumber(a.pain?.vas) },
      };
    case 'history':
      return { history: sectionToApi('history', a.history) };
    case 'examination':
      return {
        observation: sectionToApi('observation', a.observation),
        palpation: sectionToApi('palpation', a.palpation),
        testing: sectionToApi('testing', a.testing),
      };
    case 'diagnosis':
      return { diagnosis: str(a.diagnosis).trim(), problem_list: str(a.problemList).trim() };
    case 'treatment':
      return { treatment: treatmentToApi(a.treatment) };
    default:
      throw new Error(`Unknown assessment form: ${kind}`);
  }
}

/** Display name of whoever wrote or uploaded the row. */
const author = row => row.created_by?.full_name || row.uploaded_by?.full_name || '';

export const reevaluationFromApi = row => ({
  id: String(row.reevaluation_id),
  date: row.reevaluation_date || '',
  pain: row.pain_score === null || row.pain_score === undefined ? '' : String(row.pain_score),
  findings: row.findings || '',
  plan: row.plan || '',
  author: author(row),
});

export const followUpFromApi = row => ({
  id: String(row.follow_up_id),
  date: row.follow_up_date || '',
  findings: row.findings || '',
  nextDate: row.next_follow_up_date || '',
  remarks: row.remarks || '',
  author: author(row),
});

export const noteFromApi = row => ({
  id: `note-${row.note_id}`,
  noteId: row.note_id,
  date: row.note_date || '',
  text: row.text || '',
  author: author(row),
  authorUserId: row.created_by?.user_id ?? null,
});

export const documentFromApi = row => ({
  id: String(row.document_id),
  name: row.name || 'Medical document',
  contentType: row.content_type || '',
  sizeBytes: row.size_bytes || 0,
  fileUrl: row.file_url || '',
  uploadedOn: (row.uploaded_at || '').slice(0, 10),
  isImage: /^image\//.test(row.content_type || ''),
  author: author(row),
  authorUserId: row.uploaded_by?.user_id ?? null,
});

/** Re-evaluation form values -> POST / PUT body. */
const reevaluationBody = row => ({
  reevaluation_date: row.date,
  findings: str(row.findings).trim(),
  pain_score: toNumber(row.pain),
  plan: str(row.plan).trim(),
});

/** Follow-up form values -> POST / PUT body. */
const followUpBody = row => ({
  follow_up_date: row.date,
  findings: str(row.findings).trim(),
  next_follow_up_date: row.nextDate || null,
  remarks: str(row.remarks).trim(),
});

/** GET …/chart response -> what PatientDetailScreen renders. */
export function chartFromApi(data = {}) {
  const assessment = data.assessment || {};
  return {
    assessment: assessmentFromApi(assessment.data),
    version: assessment.version ?? 0,
    reevaluations: (data.reevaluations || []).map(reevaluationFromApi),
    followUps: (data.follow_ups || []).map(followUpFromApi),
    notes: (data.notes || []).map(noteFromApi),
    documents: (data.documents || []).map(documentFromApi),
  };
}

/** One item per line (or comma), trimmed, empty lines dropped. The API removes duplicates. */
export function parseList(text) {
  return String(text || '')
    .split(/[\n,]/)
    .map(item => item.trim())
    .filter(Boolean);
}

const patientChartService = {
  async getChart(patientId) {
    return chartFromApi(unwrap(await apiClient.get(`${path(patientId)}/chart`)));
  },

  /**
   * Saves one form. `version` is the assessment version the screen last read:
   * if someone else saved since, the API answers 409 instead of overwriting.
   * @returns {{ assessment, version }}
   */
  async saveSection(patientId, kind, assessment, version) {
    const body = { ...sectionPayload(kind, assessment) };
    if (version !== undefined && version !== null) body.expected_version = version;
    const data = unwrap(await apiClient.put(`${path(patientId)}/assessment`, body));
    return { assessment: assessmentFromApi(data.data), version: data.version };
  },

  async addReevaluation(patientId, row) {
    return reevaluationFromApi(unwrap(await apiClient.post(`${path(patientId)}/reevaluations`, reevaluationBody(row))));
  },

  async updateReevaluation(patientId, id, row) {
    return reevaluationFromApi(
      unwrap(await apiClient.put(`${path(patientId)}/reevaluations/${id}`, reevaluationBody(row))),
    );
  },

  async deleteReevaluation(patientId, id) {
    unwrap(await apiClient.delete(`${path(patientId)}/reevaluations/${id}`));
  },

  async addFollowUp(patientId, row) {
    return followUpFromApi(unwrap(await apiClient.post(`${path(patientId)}/follow-ups`, followUpBody(row))));
  },

  async updateFollowUp(patientId, id, row) {
    return followUpFromApi(unwrap(await apiClient.put(`${path(patientId)}/follow-ups/${id}`, followUpBody(row))));
  },

  async deleteFollowUp(patientId, id) {
    unwrap(await apiClient.delete(`${path(patientId)}/follow-ups/${id}`));
  },

  async addNote(patientId, text) {
    return noteFromApi(unwrap(await apiClient.post(`${path(patientId)}/notes`, { text: str(text).trim() })));
  },

  /** `note` is a row from chartFromApi (its server id is `noteId`). Admin or the author only. */
  async updateNote(patientId, note, text) {
    return noteFromApi(
      unwrap(await apiClient.put(`${path(patientId)}/notes/${note.noteId}`, { text: str(text).trim() })),
    );
  },

  async deleteNote(patientId, note) {
    unwrap(await apiClient.delete(`${path(patientId)}/notes/${note.noteId}`));
  },

  /** Changes only the display name. Admin or the uploader only. */
  async renameDocument(patientId, id, name) {
    return documentFromApi(
      unwrap(await apiClient.patch(`${path(patientId)}/documents/${id}`, { name: str(name).trim() })),
    );
  },

  async deleteDocument(patientId, id) {
    unwrap(await apiClient.delete(`${path(patientId)}/documents/${id}`));
  },

  /** `asset` is a browser File. */
  async uploadDocument(patientId, asset, name = 'Medical document') {
    return documentFromApi(unwrap(await postFile(`${path(patientId)}/documents`, asset, { name })));
  },

  /** Object URL for a document: the file is only served with the bearer token. Revoke it when done. */
  documentUrl(document) {
    return fetchBlobUrl(document.fileUrl);
  },

  /** Each list sent replaces the stored one. Returns the updated patient. */
  async updateMedicalInfo(patientId, { allergies, medicalHistory }) {
    const body = {};
    if (allergies !== undefined) body.allergies = allergies;
    if (medicalHistory !== undefined) body.medical_history = medicalHistory;
    return patientFromApi(unwrap(await apiClient.patch(`${path(patientId)}/medical-info`, body)));
  },
};

export default patientChartService;
