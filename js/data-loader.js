/* Modular JSON data loader with caching and custom uploaded branch JSON support */

const cache = new Map();

async function fetchJson(path) {
  if (cache.has(path)) return cache.get(path);
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Failed to load ${path} (${res.status})`);
  }
  const data = await res.json();
  cache.set(path, data);
  return data;
}

export async function loadMeta() {
  return fetchJson('./data/gate2027_meta.json');
}

export async function loadGaCommon() {
  return fetchJson('./data/ga_common.json');
}

export async function loadCareerExams() {
  return fetchJson('./data/career_exams.json');
}

export async function loadPaperData(code, customPapers = {}) {
  const safeCode = (code || 'CS').toUpperCase();
  if (customPapers && customPapers[safeCode]) {
    return customPapers[safeCode];
  }
  return fetchJson(`./data/papers/${safeCode}.json`);
}

export function validateCustomPaperJson(obj, fallbackCode) {
  if (!obj || typeof obj !== 'object') {
    throw new Error('JSON root must be an object.');
  }
  if (!Array.isArray(obj.topics) || obj.topics.length === 0) {
    throw new Error('JSON must contain a non-empty "topics" array.');
  }
  const code = String(obj.code || fallbackCode || 'CUSTOM').toUpperCase();
  const normalizedTopics = obj.topics.map((t, i) => {
    const sub = String(t.subtopic || t.title || '').trim();
    if (!sub) throw new Error(`Topic #${i + 1} is missing "subtopic".`);
    const level = String(t.level || 'TEMPLATE').toUpperCase();
    return {
      id: String(t.id || `${code.toLowerCase()}-u-${i + 1}`),
      rank: Number.isFinite(Number(t.rank)) ? Number(t.rank) : i + 1,
      subject: String(t.subject || 'General'),
      subtopic: sub,
      hits: Number.isFinite(Number(t.hits)) ? Number(t.hits) : null,
      denominator: Number.isFinite(Number(t.denominator)) ? Number(t.denominator) : null,
      chancePercent: Number.isFinite(Number(t.chancePercent)) ? Number(t.chancePercent) : null,
      level,
      tag: String(t.tag || 'User-uploaded PYQ JSON'),
      mustDo8of8: Boolean(t.mustDo8of8),
      recentHits: Number.isFinite(Number(t.recentHits)) ? Number(t.recentHits) : null,
      momentum: t.momentum || null,
      momentumPp: Number.isFinite(Number(t.momentumPp)) ? Number(t.momentumPp) : null,
      updated2027: Boolean(t.updated2027),
      status: t.status || 'active',
      estHours: Number.isFinite(Number(t.estHours)) && Number(t.estHours) > 0 ? Number(t.estHours) : 4,
      overlapKey: t.overlapKey || null,
    };
  });

  const subjectSet = new Map();
  for (const s of Array.isArray(obj.subjects) ? obj.subjects : []) {
    if (s && s.id) {
      subjectSet.set(s.id, {
        id: String(s.id),
        name: String(s.name || s.id),
        syllabus2027Status: s.syllabus2027Status || 'unchanged',
      });
    }
  }
  for (const t of normalizedTopics) {
    if (!subjectSet.has(t.subject)) {
      subjectSet.set(t.subject, { id: t.subject, name: t.subject, syllabus2027Status: 'unchanged' });
    }
  }

  return {
    schemaVersion: '1.0.0',
    code,
    name: String(obj.name || code),
    shortName: String(obj.shortName || code),
    category: String(obj.category || 'Custom Uploaded'),
    verified: Boolean(obj.verified),
    pyqStatus: 'custom',
    dataBadge: String(obj.dataBadge || 'User-Uploaded Branch PYQ JSON'),
    markSplit: obj.markSplit || { label: 'Confirm mark split on gate2027.iitm.ac.in' },
    honestyNote: String(obj.honestyNote || 'Custom PYQ JSON uploaded locally by user (stored only in browser localStorage).'),
    subjects: Array.from(subjectSet.values()),
    topics: normalizedTopics,
  };
}
