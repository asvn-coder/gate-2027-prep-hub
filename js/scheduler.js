/* Time-Adaptive Dynamic Study Scheduler Engine */

import { computeCountdown, getShiftInfo } from './utils.js';

const LEVEL_MULTIPLIER = {
  beginner: 1.3,
  intermediate: 1.0,
  revision: 0.55,
};

export function getTargetDateIso(meta, state) {
  if (state.customTargetDate) {
    return `${state.customTargetDate}T09:30:00+05:30`;
  }
  const { chosen } = getShiftInfo(meta, state.primaryBranch, state.selectedShift);
  if (chosen) return chosen.startIso;
  return '2027-02-06T09:30:00+05:30';
}

export function getTimeBucket(daysLeft) {
  if (daysLeft <= 21) {
    return {
      id: 'emergency',
      label: 'Emergency / Crunch Mode (≤ 21 days)',
      badgeClass: 'badge-crimson',
      description: 'Strictly GA essentials + 11 Mandatory "8/8 Recent" subtopics + top L1 active core + rapid PYQ revision. Excludes L3, L4, cooling & retired topics.',
    };
  }
  if (daysLeft <= 60) {
    return {
      id: 'short',
      label: 'Short-Term Pass & Focus (22–60 days)',
      badgeClass: 'badge-orange',
      description: 'GA (15 marks) + all L1 Guaranteed Core (22) + Rising L2/L3 topics (#23, #26, #33, #44, #47, #48) + mock/PYQ blocks, capped to daily study hours.',
    };
  }
  if (daysLeft <= 120) {
    return {
      id: 'medium',
      label: 'Medium-Term Strong Score (61–120 days)',
      badgeClass: 'badge-amber',
      description: 'GA + L1 + L2 + L3 Active (skipping retired topics) with weekly full mocks & spaced revision cycles.',
    };
  }
  return {
    id: 'long',
    label: 'Long-Term Mastery (121+ days)',
    badgeClass: 'badge-teal',
    description: 'Complete revised 2027 syllabus across all active levels + multi-round spaced revision + full PYQ & mock test calendar.',
  };
}

function priorityScore(topic) {
  let score = 0;
  if (topic.mustDo8of8) score += 1000;
  if (topic.level === 'L1') score += 500;
  else if (topic.level === 'L2') score += 300;
  else if (topic.level === 'L3') score += 160;
  else if (topic.level === 'L4') score += 80;
  else score += 200; // template
  if (topic.momentum === 'rising') score += 90 + (topic.momentumPp || 0);
  if (topic.momentum === 'cooling') score -= 45;
  if (topic.status === 'inactive') score -= 120;
  if (topic.status === 'retired') score -= 900;
  score += (topic.chancePercent || 0);
  return score;
}

export function computeDeduplication(primaryPaper, secondaryPaper) {
  if (!secondaryPaper || secondaryPaper.code === primaryPaper?.code) {
    return { hasSecond: false, dedupedTopics: [], commonGroups: ['GA'], savedHours: 0 };
  }
  const primaryOverlapKeys = new Set(
    (primaryPaper?.topics || []).map((t) => t.overlapKey).filter(Boolean)
  );
  const dedupedTopics = [];
  let savedHours = 0;
  for (const t of secondaryPaper.topics || []) {
    if (t.overlapKey && primaryOverlapKeys.has(t.overlapKey)) {
      dedupedTopics.push({ ...t, paperCode: secondaryPaper.code });
      savedHours += t.estHours || 4;
    }
  }
  return {
    hasSecond: true,
    dedupedTopics,
    commonGroups: ['GA (15 marks — counted once)', ...Array.from(primaryOverlapKeys)],
    savedHours,
  };
}

export function generateStudyPlan({ meta, primaryPaper, secondaryPaper, gaData, state }) {
  const targetIso = getTargetDateIso(meta, state);
  const countdown = computeCountdown(targetIso);
  const daysLeft = countdown.passed ? 1 : Math.max(1, countdown.totalDays);
  const dailyHours = Math.min(12, Math.max(1, Number(state.dailyHours) || 4));
  const totalAvailHours = daysLeft * dailyHours;
  const bucket = getTimeBucket(daysLeft);
  const mult = LEVEL_MULTIPLIER[state.currentLevel] || 1.0;
  const mode = state.targetMode || 'safe';
  const includeRetired = Boolean(state.includeRetiredInPlan);
  const completed = state.completedTopics || {};
  const isVerifiedCS = primaryPaper?.code === 'CS' && primaryPaper?.verified;

  // Build candidate primary topics
  const rawTopics = (primaryPaper?.topics || []).map((t) => ({
    ...t,
    paperCode: primaryPaper.code,
  }));

  const filtered = rawTopics.filter((t) => {
    if (t.status === 'retired' && !includeRetired) return false;
    if (!isVerifiedCS) return true; // Template branches include all syllabus sections

    if (bucket.id === 'emergency' || mode === 'survival') {
      if (t.status === 'inactive') return false;
      if (t.momentum === 'cooling') return false;
      return Boolean(t.mustDo8of8 || t.level === 'L1');
    }
    if (bucket.id === 'short') {
      if (t.status === 'inactive') return false;
      const isRisingFocus = ['rising'].includes(t.momentum) && [23, 26, 33, 44, 47, 48].includes(t.rank);
      if (mode === 'top') {
        return t.level === 'L1' || t.level === 'L2' || isRisingFocus;
      }
      return t.level === 'L1' || isRisingFocus || (t.mustDo8of8);
    }
    if (bucket.id === 'medium') {
      if (t.status === 'inactive' && mode !== 'top') return false;
      return t.level === 'L1' || t.level === 'L2' || t.level === 'L3' || t.momentum === 'rising';
    }
    return true;
  });

  // Sort by highest ROI first
  filtered.sort((a, b) => priorityScore(b) - priorityScore(a));

  // Optional 2nd paper non-overlapping topics (only added if medium/long or requested)
  const dedup = computeDeduplication(primaryPaper, secondaryPaper);
  const secondaryUnique = [];
  if (dedup.hasSecond) {
    const primaryKeys = new Set(rawTopics.map((t) => t.overlapKey).filter(Boolean));
    for (const t of secondaryPaper.topics || []) {
      if (t.status === 'retired' && !includeRetired) continue;
      if (t.overlapKey && primaryKeys.has(t.overlapKey)) continue;
      secondaryUnique.push({ ...t, paperCode: secondaryPaper.code, isSecondary: true });
    }
  }

  // GA essential blocks
  const gaItems = (gaData?.sections || []).flatMap((s) =>
    s.topics.map((t) => ({
      id: t.id,
      subject: `GA · ${s.name}`,
      subtopic: t.title,
      paperCode: 'GA',
      level: 'GA',
      estHours: 1.5,
      isGA: true,
      mustDo8of8: true,
      status: 'active',
    }))
  );

  // Build ordered queue (remaining incomplete first, keeping completed tracked separately)
  const poolPrimary = filtered;
  const activeCount = rawTopics.filter((t) => t.status !== 'retired').length;
  const poolTotal = poolPrimary.length + gaItems.length;
  const poolDone = [...poolPrimary, ...gaItems].filter((t) => Boolean(completed[t.id])).length;

  const remainingPrimary = poolPrimary
    .filter((t) => !completed[t.id])
    .map((t) => ({
      ...t,
      scaledHours: Math.max(1, Math.round((t.estHours || 4) * mult * 2) / 2),
    }));
  const remainingGa = gaItems
    .filter((t) => !completed[t.id])
    .map((t) => ({
      ...t,
      scaledHours: Math.max(0.5, Math.round(t.estHours * mult * 2) / 2),
    }));
  const remainingSecondary =
    bucket.id === 'emergency'
      ? []
      : secondaryUnique
          .filter((t) => !completed[t.id])
          .map((t) => ({
            ...t,
            scaledHours: Math.max(1, Math.round((t.estHours || 4) * mult * 2) / 2),
          }));

  const remainingWorkloadHours = [
    ...remainingPrimary,
    ...remainingGa,
    ...remainingSecondary,
  ].reduce((acc, it) => acc + it.scaledHours, 0);

  // Interleave GA and core topics realistically across available days
  const queue = [];
  let gi = 0;
  let pi = 0;
  while (pi < remainingPrimary.length || gi < remainingGa.length) {
    if (gi < remainingGa.length && (pi % 3 === 0 || pi >= remainingPrimary.length)) {
      queue.push(remainingGa[gi++]);
    }
    if (pi < remainingPrimary.length) {
      queue.push(remainingPrimary[pi++]);
    }
  }
  for (const s of remainingSecondary) {
    queue.push(s);
  }

  // Pack into daily checklist (cap rendered schedule cleanly at 180 days max for UI speed, summarize remainder)
  const scheduleDays = [];
  const capDays = Math.min(daysLeft, 180);
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  // Reserve periodic revision / mock days for medium & long plans, final rapid revision for crunch
  let qi = 0;
  let overflowCount = 0;
  let scheduledTopicsHours = 0;

  for (let d = 0; d < capDays; d++) {
    const dt = new Date(startDate);
    dt.setDate(startDate.getDate() + d);
    const dateLabel = dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

    const isLastDay = d === daysLeft - 1;
    const isMockDay =
      (bucket.id === 'short' && d > 0 && (d + 1) % 7 === 0) ||
      (bucket.id === 'medium' && d > 0 && (d + 1) % 7 === 0) ||
      (bucket.id === 'long' && d > 0 && (d + 1) % 10 === 0);

    if (isLastDay && d > 0) {
      scheduleDays.push({
        dayNum: d + 1,
        dateLabel,
        kind: 'revision',
        title: 'Final Day Formula & Error-Log Review',
        hours: Math.min(dailyHours, 4),
        items: [],
        note: 'Light review of handwritten formulas, 8/8 recent patterns, and rest early before CBT.',
      });
      continue;
    }

    if (isMockDay && qi < queue.length) {
      scheduleDays.push({
        dayNum: d + 1,
        dateLabel,
        kind: 'mock',
        title: bucket.id === 'short' ? 'PYQ Timed Block + Mistake Analysis' : 'Full-Length Mock Test (3 hrs) + Analysis',
        hours: Math.min(dailyHours, 5),
        items: [],
        note: 'Simulate 9:30 AM / 2:30 PM CBT slot, avoid MCQ negative marking guesses, log weak subtopics.',
      });
      continue;
    }

    if (qi >= queue.length) {
      if (d < 45 || (d + 1) % 5 === 0) {
        scheduleDays.push({
          dayNum: d + 1,
          dateLabel,
          kind: 'revision',
          title: 'Spaced Revision & Full-Length Mock Cycle',
          hours: dailyHours,
          items: [],
          note: 'All targeted new topics scheduled! Cycle through Weak/Formula bookmarked topics & recent 2022–2026 PYQs.',
        });
      }
      continue;
    }

    const dayItems = [];
    let usedHours = 0;
    while (qi < queue.length) {
      const item = queue[qi];
      // Guarantee at least 1 topic per day; otherwise fit strictly within dailyHours
      if (dayItems.length > 0 && usedHours + item.scaledHours > dailyHours) {
        break;
      }
      dayItems.push(item);
      usedHours += item.scaledHours;
      scheduledTopicsHours += item.scaledHours;
      qi += 1;
      if (usedHours >= dailyHours - 0.25 && bucket.id === 'emergency') break;
    }

    scheduleDays.push({
      dayNum: d + 1,
      dateLabel,
      kind: 'study',
      title: dayItems.length === 1 ? dayItems[0].subject : `${dayItems.length} Focused Blocks`,
      hours: Math.round(usedHours * 10) / 10,
      items: dayItems,
      note:
        bucket.id === 'emergency'
          ? 'Crunch sprint: concept snapshot + last 5 years PYQs only.'
          : 'Concept + handwritten formula note + immediate PYQ drill.',
    });
  }

  if (qi < queue.length) {
    overflowCount = queue.length - qi;
  }

  const totalRemainingTopics = queue.length;
  const fitRatio = remainingWorkloadHours > 0 ? Math.min(1, totalAvailHours / remainingWorkloadHours) : 1;
  const projectedCoveragePct =
    poolTotal > 0 ? Math.min(100, Math.round(((poolDone + (totalRemainingTopics - overflowCount)) / poolTotal) * 100)) : 100;

  return {
    targetIso,
    daysLeft,
    dailyHours,
    totalAvailHours,
    bucket,
    mode,
    currentLevel: state.currentLevel,
    isVerifiedCS,
    activeCount,
    poolPrimaryCount: poolPrimary.length,
    poolGaCount: gaItems.length,
    poolTotal,
    poolDone,
    remainingWorkloadHours: Math.round(remainingWorkloadHours * 10) / 10,
    scheduledTopicsHours: Math.round(scheduledTopicsHours * 10) / 10,
    fitRatio: Math.round(fitRatio * 100),
    overflowCount,
    projectedCoveragePct,
    dedup,
    scheduleDays,
    omittedRetiredCount: rawTopics.filter((t) => t.status === 'retired').length,
    omittedCount: rawTopics.length - filtered.length,
    cappedPreview: daysLeft > 180,
  };
}
