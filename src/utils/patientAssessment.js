const text = value => String(value || '').trim();

export const GOAL_OPTIONS = [
  { label: 'Short term goal', value: 'short' },
  { label: 'Long term goal', value: 'long' },
];

export const SHORT_TERM_DAYS = 10;
export const LONG_TERM_DAYS = 30;

export const EMPTY_ASSESSMENT = {
  contact2: '',
  occupation: '',
  height: '',
  weight: '',
  complaints: '',
  pain: {
    site: '',
    onset: '',
    character: '',
    radiating: '',
    associated: '',
    pattern: '',
    factors: '',
    vas: '',
  },
  history: {
    present: '',
    past: '',
    diet: '',
    appetite: '',
    sleep: '',
    bowel: '',
    others: '',
    social: '',
    family: '',
  },
  observation: {
    conscious: '',
    build: '',
    ambulation: '',
    aids: '',
    swelling: '',
    effusion: '',
    edema: '',
    skin: '',
    muscle: '',
    tendon: '',
    alignment: '',
    limbLength: '',
    gait: '',
    posture: '',
  },
  palpation: {
    tenderness: '',
    crepitus: '',
    temperature: '',
    edema: '',
    skin: '',
    bone: '',
    muscle: '',
    tendon: '',
    ligament: '',
    capsule: '',
    bursa: '',
  },
  testing: {
    rom: '',
    endFeel: '',
    mmt: '',
    ligament: '',
    girth: '',
    limbLength: '',
    posture: '',
    gait: '',
    neuro: '',
    special: '',
    investigations: '',
  },
  diagnosis: '',
  problemList: '',
  treatment: {
    goalType: '',
    shortTerm: '',
    longTerm: '',
    plan: '',
    selectedDays: [],
    dayNotes: {},
  },
  reevaluations: [],
  followUps: [],
};

export const ASSESSMENT_FORMS = {
  contact: {
    title: 'Add contact details',
    fields: [
      { path: 'contact2', label: 'Mobile 2', placeholder: 'Second contact number' },
      { path: 'occupation', label: 'Occupation' },
      { path: 'height', label: 'Height (cm)' },
      { path: 'weight', label: 'Weight (kg)' },
    ],
  },
  complaints: {
    title: 'Add complaints',
    fields: [
      { path: 'complaints', label: 'Chief complaints', multiline: true },
      { path: 'pain.site', label: 'Site and side of pain' },
      { path: 'pain.onset', label: 'Onset', placeholder: 'Sudden or gradual' },
      { path: 'pain.character', label: 'Character of pain', placeholder: 'Sharp, dull aching, nagging, tingling, pricking' },
      { path: 'pain.radiating', label: 'Radiating?' },
      { path: 'pain.associated', label: 'Associated symptoms', placeholder: 'Numbness, tingling, weakness' },
      { path: 'pain.pattern', label: 'Continuous or intermittent' },
      { path: 'pain.factors', label: 'Aggravating and relieving factors', multiline: true },
      { path: 'pain.vas', label: 'Pain severity on VAS scale', placeholder: '0 to 10' },
    ],
  },
  history: {
    title: 'Add history',
    fields: [
      { path: 'history.present', label: 'History of present illness', multiline: true },
      { path: 'history.past', label: 'History of past illness', multiline: true },
      { path: 'history.diet', label: 'Diet' },
      { path: 'history.appetite', label: 'Appetite' },
      { path: 'history.sleep', label: 'Sleep' },
      { path: 'history.bowel', label: 'Bowel and bladder habits' },
      { path: 'history.others', label: 'Others', placeholder: 'Smoking, alcoholism' },
      { path: 'history.social', label: 'Social history', placeholder: 'Social status, educational status', multiline: true },
      { path: 'history.family', label: 'Family history', multiline: true },
    ],
  },
  examination: {
    title: 'Add examination',
    fields: [
      { path: 'observation.conscious', label: 'Conscious status' },
      { path: 'observation.build', label: 'Build' },
      { path: 'observation.ambulation', label: 'Ambulation', placeholder: 'Independent, wheelchair, stretcher, walking aids' },
      { path: 'observation.aids', label: 'Protective and functional aids' },
      { path: 'observation.swelling', label: 'Swelling' },
      { path: 'observation.effusion', label: 'Effusion' },
      { path: 'observation.edema', label: 'Edema' },
      { path: 'observation.skin', label: 'Skin', placeholder: 'Discoloration, shininess, hair loss, dryness, wound, scar' },
      { path: 'observation.muscle', label: 'Muscle', placeholder: 'Bulk and contour' },
      { path: 'observation.tendon', label: 'Tendon', placeholder: 'Swelling, redness, pain, restricted movement' },
      { path: 'observation.alignment', label: 'Limb alignment' },
      { path: 'observation.limbLength', label: 'Limb length' },
      { path: 'observation.gait', label: 'Gait deviations' },
      { path: 'observation.posture', label: 'Postural alterations', multiline: true },
      { path: 'palpation.tenderness', label: 'Tenderness and grades' },
      { path: 'palpation.crepitus', label: 'Crepitus' },
      { path: 'palpation.temperature', label: 'Temperature' },
      { path: 'palpation.edema', label: 'Oedema', placeholder: 'Pitting or non-pitting' },
      { path: 'palpation.skin', label: 'Palpation: skin' },
      { path: 'palpation.bone', label: 'Bone' },
      { path: 'palpation.muscle', label: 'Palpation: muscle' },
      { path: 'palpation.tendon', label: 'Palpation: tendon' },
      { path: 'palpation.ligament', label: 'Ligament' },
      { path: 'palpation.capsule', label: 'Capsule' },
      { path: 'palpation.bursa', label: 'Bursa' },
      { path: 'testing.rom', label: 'ROM', multiline: true },
      { path: 'testing.endFeel', label: 'Pathological end feel' },
      { path: 'testing.mmt', label: 'MMT and grades', multiline: true },
      { path: 'testing.ligament', label: 'Ligament function testing', multiline: true },
      { path: 'testing.girth', label: 'Muscle girth measurement' },
      { path: 'testing.limbLength', label: 'Limb length measurement', placeholder: 'True and apparent' },
      { path: 'testing.posture', label: 'Posture' },
      { path: 'testing.gait', label: 'Gait' },
      { path: 'testing.neuro', label: 'Neurological testing', placeholder: 'Sensations and reflexes', multiline: true },
      { path: 'testing.special', label: 'Special tests', multiline: true },
      { path: 'testing.investigations', label: 'Investigations', multiline: true },
    ],
  },
  diagnosis: {
    title: 'Add diagnosis',
    fields: [
      { path: 'diagnosis', label: 'Provisional diagnosis', multiline: true },
      { path: 'problemList', label: 'Problem list', multiline: true },
    ],
  },
};

export const RECORD_FIELDS = {
  pain: [
    ['pain.site', 'Site and side'],
    ['pain.onset', 'Onset'],
    ['pain.character', 'Character'],
    ['pain.radiating', 'Radiating'],
    ['pain.associated', 'Associated symptoms'],
    ['pain.pattern', 'Pattern'],
    ['pain.factors', 'Aggravating and relieving factors'],
    ['pain.vas', 'VAS'],
  ],
  history: [
    ['history.present', 'Present illness'],
    ['history.past', 'Past illness'],
    ['history.diet', 'Diet'],
    ['history.appetite', 'Appetite'],
    ['history.sleep', 'Sleep'],
    ['history.bowel', 'Bowel and bladder'],
    ['history.others', 'Others'],
    ['history.social', 'Social history'],
    ['history.family', 'Family history'],
  ],
  observation: [
    ['observation.conscious', 'Conscious status'],
    ['observation.build', 'Build'],
    ['observation.ambulation', 'Ambulation'],
    ['observation.aids', 'Protective and functional aids'],
    ['observation.swelling', 'Swelling'],
    ['observation.effusion', 'Effusion'],
    ['observation.edema', 'Edema'],
    ['observation.skin', 'Skin'],
    ['observation.muscle', 'Muscle'],
    ['observation.tendon', 'Tendon'],
    ['observation.alignment', 'Limb alignment'],
    ['observation.limbLength', 'Limb length'],
    ['observation.gait', 'Gait deviations'],
    ['observation.posture', 'Postural alterations'],
  ],
  palpation: [
    ['palpation.tenderness', 'Tenderness'],
    ['palpation.crepitus', 'Crepitus'],
    ['palpation.temperature', 'Temperature'],
    ['palpation.edema', 'Oedema'],
    ['palpation.skin', 'Skin'],
    ['palpation.bone', 'Bone'],
    ['palpation.muscle', 'Muscle'],
    ['palpation.tendon', 'Tendon'],
    ['palpation.ligament', 'Ligament'],
    ['palpation.capsule', 'Capsule'],
    ['palpation.bursa', 'Bursa'],
  ],
  testing: [
    ['testing.rom', 'ROM'],
    ['testing.endFeel', 'Pathological end feel'],
    ['testing.mmt', 'MMT and grades'],
    ['testing.ligament', 'Ligament function testing'],
    ['testing.girth', 'Muscle girth'],
    ['testing.limbLength', 'Limb length measurement'],
    ['testing.posture', 'Posture'],
    ['testing.gait', 'Gait'],
    ['testing.neuro', 'Neurological testing'],
    ['testing.special', 'Special tests'],
    ['testing.investigations', 'Investigations'],
  ],
};

const clone = value => JSON.parse(JSON.stringify(value));

const asList = value => (Array.isArray(value) ? value : []);

export function dayCount(goalType) {
  return goalType === 'long' ? LONG_TERM_DAYS : SHORT_TERM_DAYS;
}

export function goalLabel(goalType) {
  if (goalType === 'long') return 'Long term goal';
  if (goalType === 'short') return 'Short term goal';
  return '';
}

function migrateTreatment(saved) {
  const base = clone(EMPTY_ASSESSMENT.treatment);
  const source = saved && typeof saved === 'object' ? saved : {};
  const dayNotes = { ...(source.dayNotes || {}) };
  if (Array.isArray(source.days)) {
    source.days.forEach((value, index) => {
      if (text(value) && !dayNotes[String(index + 1)]) dayNotes[String(index + 1)] = text(value);
    });
  }
  const selectedDays = asList(source.selectedDays).map(String);
  Object.keys(dayNotes).forEach(day => {
    if (!selectedDays.includes(day)) selectedDays.push(day);
  });
  let goalType = source.goalType || '';
  if (!goalType && text(source.longTerm) && !text(source.shortTerm)) goalType = 'long';
  if (!goalType && (text(source.shortTerm) || selectedDays.length)) goalType = 'short';
  return {
    ...base,
    ...source,
    goalType,
    selectedDays: selectedDays.sort((a, b) => Number(a) - Number(b)),
    dayNotes,
  };
}

export function mergeAssessment(saved) {
  const base = clone(EMPTY_ASSESSMENT);
  if (!saved || typeof saved !== 'object') return base;
  const next = { ...base, ...saved };
  ['pain', 'history', 'observation', 'palpation', 'testing'].forEach(key => {
    next[key] = { ...base[key], ...(saved[key] || {}) };
  });
  next.treatment = migrateTreatment(saved.treatment);
  next.reevaluations = asList(saved.reevaluations);
  if (!next.reevaluations.length && text(saved.reevaluation)) {
    next.reevaluations = [{ id: 'legacy-reeval', date: '', pain: '', findings: saved.reevaluation, plan: '' }];
  }
  next.followUps = asList(saved.followUps);
  if (!next.followUps.length && text(saved.followUp)) {
    next.followUps = [{ id: 'legacy-follow', date: '', findings: saved.followUp, nextDate: '', remarks: '' }];
  }
  return next;
}

export function readPath(source, path) {
  return path.split('.').reduce((value, key) => (value == null ? '' : value[key]), source);
}

export function writePath(source, path, value) {
  const next = clone(source);
  const keys = path.split('.');
  let cursor = next;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      cursor[key] = value;
      return;
    }
    cursor[key] = Array.isArray(cursor[key]) ? [...cursor[key]] : { ...(cursor[key] || {}) };
    cursor = cursor[key];
  });
  return next;
}

export function recordRows(source, labels, fallbacks = {}) {
  return labels.map(([path, label]) => ({
    id: path,
    field: label,
    record: text(readPath(source, path)) || text(fallbacks[path]) || '—',
  }));
}
