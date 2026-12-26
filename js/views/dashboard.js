/* Dashboard View — Flagship Readiness, Live Countdown, Alerts & SVG Analytics */

import { esc, computeCountdown, getShiftInfo, computeTopicStats, formatShortDate } from '../utils.js';
import { renderProgressRing, renderLevelDistributionChart, renderMomentumChart, renderSubjectHeatmap } from '../charts.js';
import { getDisplayStreak } from '../storage.js';
import { getTargetDateIso, getTimeBucket, computeDeduplication } from '../scheduler.js';
import { icon } from '../icons.js';

export function renderDashboardView(ctx) {
  const { meta, primaryPaper, secondaryPaper, gaData, state } = ctx;
  const paperMeta = meta.papers.find((p) => p.code === state.primaryBranch) || meta.papers[0];
  const shiftInfo = getShiftInfo(meta, state.primaryBranch, state.selectedShift);
  const targetIso = getTargetDateIso(meta, state);
  const cd = computeCountdown(targetIso);
  const bucket = getTimeBucket(cd.passed ? 1 : cd.totalDays);
  const stats = computeTopicStats(primaryPaper, gaData, state);
  const streak = getDisplayStreak(state);
  const dedup = computeDeduplication(primaryPaper, secondaryPaper);
  const isVerifiedCS = primaryPaper.code === 'CS' && primaryPaper.verified;

  const mandatory8 = (primaryPaper.topics || []).filter((t) => t.mustDo8of8);
  const mandatory8Done = mandatory8.filter((t) => Boolean(state.completedTopics[t.id])).length;

  const targetDateLabel = state.customTargetDate
    ? `Custom: ${formatShortDate(state.customTargetDate)}`
    : shiftInfo.chosen
      ? `${shiftInfo.chosen.shiftCode} · ${shiftInfo.chosen.dayLabel} (${shiftInfo.chosen.shift})`
      : 'GATE 2027 Tentative';

  const marking = meta.examPattern.negativeMarking;

  return `
    <div class="stack-lg view-enter">
      <!-- Hero Exam Banner & Live Shift Countdown -->
      <section class="hero-banner" aria-label="Selected exam overview and countdown">
        <div>
          <div class="hero-eyebrow">
            <span>${esc(meta.organizingInstitute)} · ${esc(meta.examName)}</span>
            <span class="badge ${isVerifiedCS ? 'badge-emerald' : primaryPaper.newIn2027 ? 'badge-plum' : 'badge-amber'}">
              ${esc(primaryPaper.dataBadge || (isVerifiedCS ? 'Verified Blueprint' : 'Template'))}
            </span>
            ${secondaryPaper ? `<span class="badge badge-teal">+ 2nd Paper: ${esc(secondaryPaper.code)}</span>` : ''}
          </div>
          <h1 class="hero-heading">${esc(paperMeta.code)} — ${esc(paperMeta.name)}</h1>
          <p class="hero-meta">
            <strong>Pattern:</strong> ${esc(primaryPaper.markSplit?.label || '')}<br/>
            <strong>Format:</strong> ${esc(meta.examPattern.durationLabel)}, ${esc(meta.examPattern.mode)}, ${meta.examPattern.totalQuestions} Qs (10 GA + 55 Subject), ${meta.examPattern.totalMarks} Marks
          </p>
          <div class="flex-row flex-wrap mt-2">
            <span class="badge badge-crimson" title="Negative Marking Rule">
              ${icon('alert')} MCQ: ${esc(marking.MCQ['1mark'])} / ${esc(marking.MCQ['2mark'])}
            </span>
            <span class="badge badge-emerald">MSQ &amp; NAT: Zero Neg · NO Partial Credit in MSQ</span>
          </div>
          <div class="flex-row flex-wrap mt-3 no-print">
            <button type="button" class="btn btn-primary" data-nav="scheduler">${icon('calendar')} Open Study Plan</button>
            <button type="button" class="btn" data-nav="syllabus">${icon('book')} Explore Syllabus</button>
            ${isVerifiedCS
              ? `<button type="button" class="btn" data-action="open-verification">${icon('shield')} Source Verification</button>`
              : `<button type="button" class="btn" data-action="open-upload-json">${icon('upload')} Upload Branch PYQ JSON</button>`
            }
          </div>
        </div>

        <div class="hero-countdown-panel">
          <div class="countdown-label">
            <span>Shift Countdown</span>
            <span class="mono">${esc(targetDateLabel)}</span>
          </div>
          <div class="countdown-grid" id="live-countdown-grid" data-target-iso="${esc(targetIso)}">
            <div class="countdown-cell"><div class="countdown-num" id="cd-days">${cd.days}</div><div class="countdown-unit">Days</div></div>
            <div class="countdown-cell"><div class="countdown-num" id="cd-hours">${String(cd.hours).padStart(2, '0')}</div><div class="countdown-unit">Hours</div></div>
            <div class="countdown-cell"><div class="countdown-num" id="cd-mins">${String(cd.mins).padStart(2, '0')}</div><div class="countdown-unit">Mins</div></div>
            <div class="countdown-cell"><div class="countdown-num" id="cd-secs">${String(cd.secs).padStart(2, '0')}</div><div class="countdown-unit">Secs</div></div>
          </div>
          <p class="countdown-disclaimer">
            ${esc(meta.disclaimer)} · Results: <strong>${esc(meta.resultsTentativeLabel)}</strong>
          </p>
          <div class="flex-row justify-between mt-2 text-xs">
            <span class="badge ${bucket.badgeClass}">${esc(bucket.label)}</span>
            <span class="flex-row" style="gap:4px;">${icon('flame')} <strong>${streak}d</strong> streak</span>
          </div>
        </div>
      </section>

      <!-- Honesty / Template / Revision Alert -->
      ${!isVerifiedCS ? `
        <div class="alert alert-warning" role="note">
          ${icon('alert')}
          <div>
            <strong>${esc(primaryPaper.dataBadge)}:</strong> ${esc(primaryPaper.honestyNote)}
            ${primaryPaper.optionalParts?.length ? `<div class="mt-1"><strong>Paper Sections / Choices:</strong> ${esc(primaryPaper.optionalParts.join(' · '))}</div>` : ''}
          </div>
        </div>
      ` : ''}

      ${dedup.hasSecond ? `
        <div class="alert alert-info" role="note">
          ${icon('layers')}
          <div>
            <strong>Two-Paper Deduplication Active (${esc(primaryPaper.code)} + ${esc(secondaryPaper.code)}):</strong>
            General Aptitude (15 marks) is counted once. ${dedup.dedupedTopics.length > 0
              ? `Automatically detected <strong>${dedup.dedupedTopics.length} overlapping Maths topic(s)</strong> (~${dedup.savedHours} hrs saved).`
              : 'Common Maths/GA sections tracked without duplication.'}
          </div>
        </div>
      ` : ''}

      <!-- 4 Animated Circular SVG Progress Rings -->
      <section aria-label="Progress readiness rings">
        <div class="grid-4">
          ${renderProgressRing({
            pct: stats.overallPct,
            frac: `${stats.doneActive + stats.doneGa}/${stats.activeTotal + stats.gaTotal}`,
            title: 'Overall Readiness',
            sub: 'Weighted: 15% GA + 85% Core',
            strokeColor: 'var(--accent)',
          })}
          ${renderProgressRing({
            pct: stats.gaPct,
            frac: `${stats.doneGa}/${stats.gaTotal}`,
            title: 'General Aptitude (15M)',
            sub: '20/20 sets · All 30 branches',
            strokeColor: 'var(--emerald-solid)',
          })}
          ${renderProgressRing({
            pct: stats.corePct,
            frac: `${stats.doneActive}/${stats.activeTotal}`,
            title: 'Core Subject Syllabus',
            sub: isVerifiedCS ? `${stats.activeTotal} active CS topics (excl. 3 retired)` : `${stats.activeTotal} syllabus blocks`,
            strokeColor: 'var(--teal-solid)',
          })}
          ${renderProgressRing({
            pct: stats.highPriPct,
            frac: stats.hasVerifiedHighPri ? `${stats.doneHighPri}/${stats.highPriTotal}` : `${stats.doneActive}/${stats.activeTotal}`,
            title: stats.hasVerifiedHighPri ? 'Must-Do (L1 + 8/8)' : 'Active Priority',
            sub: stats.hasVerifiedHighPri ? 'Highest-ROI core covered' : 'Upload PYQ JSON for L1 tiers',
            strokeColor: 'var(--crimson-solid)',
          })}
        </div>
      </section>

      <!-- Snapshot Metrics Strip -->
      <section class="grid-4" aria-label="Quick metrics">
        <div class="stat-mini">
          <div class="stat-mini-label">Topics Done</div>
          <div class="stat-mini-val">${stats.doneActive}/${stats.activeTotal} <span class="text-xs text-muted fw-600">active ${esc(primaryPaper.code)}</span></div>
        </div>
        <div class="stat-mini">
          <div class="stat-mini-label">${isVerifiedCS ? 'High-Chance Core Covered' : 'Branch Status'}</div>
          <div class="stat-mini-val">${isVerifiedCS ? `${stats.highPriPct}%` : primaryPaper.newIn2027 ? 'New 2027' : 'Template'}</div>
        </div>
        <div class="stat-mini">
          <div class="stat-mini-label">Daily Study Pace</div>
          <div class="stat-mini-val">${state.dailyHours} hrs/day</div>
        </div>
        <div class="stat-mini">
          <div class="stat-mini-label">Study Streak (Best ${state.studyStreak?.best || 0}d)</div>
          <div class="stat-mini-val">${streak} ${streak === 1 ? 'day' : 'days'}</div>
        </div>
      </section>

      <!-- 2027 Key Updates + CS Syllabus Revision Summary -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('spark')} GATE 2027 Key Update Alerts</h2>
              <p class="card-desc">Official changes across papers — confirm final PDFs at gate2027.iitm.ac.in</p>
            </div>
          </div>
          <div class="stack-sm">
            ${meta.key2027Updates.map((u) => {
              const cls = u.severity === 'warning' ? 'alert-warning' : u.severity === 'verified' ? 'alert-success' : 'alert-purple';
              return `
                <div class="alert ${cls}" style="padding:9px 11px;">
                  ${icon(u.severity === 'verified' ? 'shield' : u.severity === 'warning' ? 'alert' : 'info')}
                  <div><strong>${esc(u.title)}:</strong> ${esc(u.summary)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        ${isVerifiedCS ? `
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${icon('book')} CS 2027 Official Syllabus Revisions</h2>
                <p class="card-desc">${primaryPaper.syllabusRevision2027.unchangedCount} of ${primaryPaper.syllabusRevision2027.totalSections} sections unchanged; ${primaryPaper.syllabusRevision2027.rewrittenCount} rewritten</p>
              </div>
              <span class="badge badge-plum">✦ 3 Rewritten</span>
            </div>
            <div class="stack-sm">
              ${primaryPaper.syllabusRevision2027.rewrittenSections.map((r) => `
                <div style="padding:10px 12px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm); background:var(--bg-surface-alt);">
                  <div class="fw-700 text-sm" style="color:var(--plum-fg);">${esc(r.subject)}</div>
                  <div class="text-xs text-secondary mt-1">${esc(r.changes)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${icon('calendar')} Tentative Exam Shifts (${esc(primaryPaper.code)})</h2>
                <p class="card-desc">Confirm exact shift &amp; venue on your GATE 2027 admit card</p>
              </div>
            </div>
            <div class="stack-sm">
              ${shiftInfo.all.map((s) => `
                <div style="padding:10px 12px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm); background:var(--bg-surface-alt);" class="flex-row justify-between flex-wrap">
                  <div>
                    <div class="fw-700 text-sm">${esc(s.shiftCode)} — ${esc(s.dayLabel)}</div>
                    <div class="text-xs text-muted">${esc(s.shift)} · ${esc(s.timeLabel)}</div>
                  </div>
                  <button type="button" class="btn btn-sm ${shiftInfo.chosen?.shiftCode === s.shiftCode && !state.customTargetDate ? 'btn-primary' : ''}" data-action="set-shift" data-shift="${esc(s.shiftCode)}">
                    ${shiftInfo.chosen?.shiftCode === s.shiftCode && !state.customTargetDate ? 'Active Shift' : 'Track Shift'}
                  </button>
                </div>
              `).join('')}
              <p class="text-xs text-muted mt-1">Want verified PYQ analytics for ${esc(primaryPaper.code)}? Drop in your audited JSON inside the Syllabus tab anytime without editing code.</p>
            </div>
          </div>
        `}
      </section>

      <!-- CS 11 Mandatory 8/8 Spotlight -->
      ${isVerifiedCS && mandatory8.length ? `
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('flame')} 11 Mandatory Recent-Era Hits (8/8 Sets = 100% in 2022–2026)</h2>
              <p class="card-desc">Appeared in every single set from 2022 to 2026 (2022, 2023, 2024 S1/S2, 2025 S1/S2, 2026 S1/S2) · ${mandatory8Done}/${mandatory8.length} completed</p>
            </div>
            <button type="button" class="btn btn-sm" data-action="filter-mustdo">View in Syllabus</button>
          </div>
          <div class="grid-3" style="gap:9px;">
            ${mandatory8.map((t) => {
              const done = Boolean(state.completedTopics[t.id]);
              return `
                <button type="button" class="topic-row ${done ? 'completed' : ''}" style="text-align:left; padding:10px 12px; cursor:pointer;" data-action="toggle-topic" data-topic-id="${esc(t.id)}">
                  <div class="flex-row" style="gap:9px; align-items:flex-start;">
                    <span class="check-btn ${done ? 'checked' : ''}" aria-hidden="true">${icon('check')}</span>
                    <div style="min-width:0;">
                      <div class="text-xs fw-700" style="color:${done ? 'var(--emerald-fg)' : 'var(--crimson-fg)'};">#${t.rank} · ${esc(t.subject)} · ${t.chancePercent}%</div>
                      <div class="text-sm fw-600 mt-1" style="line-height:1.3;">${esc(t.subtopic)}</div>
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      <!-- Visual Analytics Charts (CS Verified Data) -->
      ${isVerifiedCS ? `
        <section class="grid-sidebar-split">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${icon('layers')} Level Distribution (60 CS Subtopics)</h2>
                <p class="card-desc">Exact counts out of 20 unique audited sets (2010–2026; 0% recent watchlist = 4 topics)</p>
              </div>
            </div>
            ${renderLevelDistributionChart(primaryPaper.levelDistribution)}
          </div>
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${icon('trendingUp')} 2022–2026 Momentum Shift</h2>
                <p class="card-desc">Top 7 Rising vs 7 Cooling Active subtopics (percentage-point delta)</p>
              </div>
            </div>
            ${renderMomentumChart(primaryPaper.topics)}
          </div>
        </section>
      ` : ''}

      <!-- Subject-wise Horizontal Fill Bars & Heatmap -->
      <section class="grid-sidebar-split">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('book')} Subject-Wise Progress (${esc(primaryPaper.code)})</h2>
              <p class="card-desc">Horizontal completion bars update instantly as you check off subtopics</p>
            </div>
          </div>
          <div class="stack-sm">
            ${stats.subjects.map((s) => {
              const pct = s.activeTotal > 0 ? Math.round((s.activeDone / s.activeTotal) * 100) : 0;
              const isRet = s.status === 'retired';
              const barCls = isRet ? 'slate' : pct >= 100 ? 'emerald' : s.l1Count >= 3 ? 'crimson' : 'teal';
              return `
                <div class="subject-bar-item">
                  <div class="subject-bar-top">
                    <span class="subject-bar-name">
                      ${esc(s.id)}
                      ${s.status === 'updated' ? `<span class="badge badge-plum">2027</span>` : ''}
                      ${s.status === 'new2027' ? `<span class="badge badge-plum">New</span>` : ''}
                      ${isRet ? `<span class="badge badge-gray">Retired</span>` : ''}
                    </span>
                    <span class="subject-bar-stats">${isRet ? `${s.total} skipped` : `${s.activeDone}/${s.activeTotal} · ${pct}%`}</span>
                  </div>
                  <div class="progress-bar-track">
                    <div class="progress-bar-fill ${barCls}" style="width:${isRet ? 0 : pct}%;"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('dashboard')} Subject Completion Heatmap</h2>
              <p class="card-desc">Red highlights high-density L1 core subjects not yet started</p>
            </div>
          </div>
          ${renderSubjectHeatmap(stats.subjects)}
          <div class="mt-3" style="border-top:1px solid var(--border-subtle); padding-top:12px;">
            <div class="text-xs fw-700 text-muted mb-2">FULL GATE 2027 TENTATIVE SCHEDULE</div>
            <div class="stack-sm" style="gap:6px;">
              ${meta.schedule.map((d) => `
                <div class="text-xs" style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:5px 8px; border-radius:6px; background:var(--bg-surface-alt);">
                  <strong>${esc(d.dayLabel)}</strong>
                  <span class="mono text-secondary">${d.sessions.map((s) => `${s.shift}: ${s.papers.join(', ')}`).join(' | ')}</span>
                </div>
              `).join('')}
            </div>
            <p class="text-xs text-muted mt-1">${esc(meta.disclaimer)}</p>
          </div>
        </div>
      </section>
    </div>
  `;
}
