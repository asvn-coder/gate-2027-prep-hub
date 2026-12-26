/* Shared utilities: escaping, dates, badge metadata, formatting */

export function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getShiftInfo(meta, paperCode, preferredShift) {
  const shifts = [];
  for (const day of meta.schedule || []) {
    for (const sess of day.sessions || []) {
      for (const p of sess.papers || []) {
        const base = p.replace(/[0-9]+$/, '');
        if (base === paperCode) {
          shifts.push({
            shiftCode: p,
            date: day.date,
            dayLabel: day.dayLabel,
            shift: sess.shift,
            timeLabel: sess.timeLabel,
            startIso: sess.startIso,
            endIso: sess.endIso,
          });
        }
      }
    }
  }
  if (!shifts.length) return { chosen: null, all: [] };
  const chosen = shifts.find((s) => s.shiftCode === preferredShift) || shifts[0];
  return { chosen, all: shifts };
}

export function computeCountdown(targetIso) {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diff = target - now;
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, mins: 0, secs: 0, totalDays: 0, passed: false };
  }
  if (diff <= 0) {
    return { days: 0, hours: 0, mins: 0, secs: 0, totalDays: 0, passed: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    days,
    hours,
    mins,
    secs,
    totalDays: Math.max(1, Math.ceil(diff / 86400000)),
    passed: false,
  };
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T09:30:00+05:30` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getLevelBadgeHtml(topic) {
  if (topic.status === 'retired') {
    return `<span class="badge badge-gray">⛔ Retired — Skip</span>`;
  }
  if (topic.status === 'inactive') {
    return `<span class="badge badge-gray">⏸ Inactive* (0/8 Watchlist)</span>`;
  }
  switch (topic.level) {
    case 'L1':
      return `<span class="badge badge-crimson">● L1 Guaranteed Core</span>`;
    case 'L2':
      return `<span class="badge badge-amber">◆ L2 Very High</span>`;
    case 'L3':
      return `<span class="badge badge-teal">▲ L3 High-Yield</span>`;
    case 'L4':
      return `<span class="badge badge-slate">○ L4 Moderate</span>`;
    case 'TEMPLATE':
      return `<span class="badge badge-gray">Template — No PYQ Stats</span>`;
    default:
      return `<span class="badge badge-slate">${esc(topic.level || 'Active')}</span>`;
  }
}

export function getTopicExtraBadges(topic, isCompleted) {
  const parts = [];
  if (isCompleted) {
    parts.push(`<span class="badge badge-emerald">✓ Completed</span>`);
  }
  if (topic.mustDo8of8) {
    parts.push(`<span class="badge badge-crimson">★ 8/8 Recent (100%)</span>`);
  }
  if (topic.momentum === 'rising' && topic.momentumPp) {
    parts.push(`<span class="badge badge-orange">↑ Rising +${topic.momentumPp}pp</span>`);
  } else if (topic.momentum === 'cooling' && topic.momentumPp) {
    parts.push(`<span class="badge badge-slate">↓ Cooling ${topic.momentumPp}pp</span>`);
  }
  if (topic.updated2027) {
    parts.push(`<span class="badge badge-plum">✦ 2027 Updated</span>`);
  }
  return parts.join(' ');
}

export function computeTopicStats(paperData, gaData, state) {
  const completed = state.completedTopics || {};
  const allTopics = paperData?.topics || [];
  const activeTopics = allTopics.filter((t) => t.status !== 'retired');
  const retiredTopics = allTopics.filter((t) => t.status === 'retired');
  const doneActive = activeTopics.filter((t) => Boolean(completed[t.id])).length;
  const doneRetired = retiredTopics.filter((t) => Boolean(completed[t.id])).length;

  const highPriTopics = activeTopics.filter((t) => t.level === 'L1' || t.mustDo8of8);
  const doneHighPri = highPriTopics.filter((t) => Boolean(completed[t.id])).length;

  const gaTopics = (gaData?.sections || []).flatMap((s) => s.topics || []);
  const doneGa = gaTopics.filter((t) => Boolean(completed[t.id])).length;

  // Overall weighted readiness: 15% GA + 85% core/subject active topics
  const gaPct = gaTopics.length ? doneGa / gaTopics.length : 0;
  const corePct = activeTopics.length ? doneActive / activeTopics.length : 0;
  const overallPct = Math.round((gaPct * 0.15 + corePct * 0.85) * 100);
  const highPriPct = highPriTopics.length ? Math.round((doneHighPri / highPriTopics.length) * 100) : Math.round(corePct * 100);

  // Per-subject breakdown
  const subjectMap = new Map();
  for (const s of paperData?.subjects || []) {
    subjectMap.set(s.id, {
      id: s.id,
      name: s.name,
      status: s.syllabus2027Status || 'unchanged',
      total: 0,
      activeTotal: 0,
      done: 0,
      activeDone: 0,
      l1Count: 0,
      chanceSum: 0,
      chanceCount: 0,
    });
  }
  for (const t of allTopics) {
    if (!subjectMap.has(t.subject)) {
      subjectMap.set(t.subject, {
        id: t.subject,
        name: t.subject,
        status: 'unchanged',
        total: 0,
        activeTotal: 0,
        done: 0,
        activeDone: 0,
        l1Count: 0,
        chanceSum: 0,
        chanceCount: 0,
      });
    }
    const entry = subjectMap.get(t.subject);
    entry.total += 1;
    const isDone = Boolean(completed[t.id]);
    if (isDone) entry.done += 1;
    if (t.status !== 'retired') {
      entry.activeTotal += 1;
      if (isDone) entry.activeDone += 1;
    }
    if (t.level === 'L1') entry.l1Count += 1;
    if (typeof t.chancePercent === 'number') {
      entry.chanceSum += t.chancePercent;
      entry.chanceCount += 1;
    }
  }

  return {
    allTotal: allTopics.length,
    activeTotal: activeTopics.length,
    doneActive,
    doneRetired,
    corePct: Math.round(corePct * 100),
    gaTotal: gaTopics.length,
    doneGa,
    gaPct: Math.round(gaPct * 100),
    highPriTotal: highPriTopics.length,
    doneHighPri,
    highPriPct,
    hasVerifiedHighPri: highPriTopics.length > 0,
    overallPct,
    subjects: Array.from(subjectMap.values()),
  };
}

export function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

export function buildYoutubeSearchUrl(topicName, teacherLabel) {
  const cleanTeacher = teacherLabel.replace(/\s*\([^)]*\)\s*/g, '').trim();
  const q = `${topicName} by ${cleanTeacher} basic playlist`;
  return {
    query: q,
    url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  };
}

export function downloadFile(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
