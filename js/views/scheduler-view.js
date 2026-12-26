/* Time-Adaptive Dynamic Study Scheduler View */

import { esc, getShiftInfo, formatShortDate } from '../utils.js';
import { generateStudyPlan } from '../scheduler.js';
import { icon } from '../icons.js';

export function renderSchedulerView(ctx) {
  const { meta, primaryPaper, secondaryPaper, gaData, state, schedulerLocal } = ctx;
  const shiftInfo = getShiftInfo(meta, state.primaryBranch, state.selectedShift);
  const plan = generateStudyPlan({ meta, primaryPaper, secondaryPaper, gaData, state });
  const completed = state.completedTopics || {};
  const openDays = schedulerLocal.openDays || new Set([1, 2, 3]);

  return `
    <div class="stack-md view-enter">
      <div class="print-only-header">
        <strong>GATE 2027 Prep Hub — Adaptive Study Plan (${esc(primaryPaper.code)}${secondaryPaper ? ` + ${esc(secondaryPaper.code)}` : ''})</strong>
        <div style="font-size:9pt;">Target: ${esc(state.customTargetDate || shiftInfo.chosen?.dayLabel || 'Feb 2027')} · ${plan.daysLeft} Days Left · ${plan.dailyHours} hrs/day · ${esc(plan.bucket.label)}</div>
      </div>

      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Time-Adaptive Study Scheduler</h1>
          <p class="page-subtitle">Automatically calibrates and rebalances every time you tick a topic or adjust daily hours — works for 7 days, 42 days, 90 days, or 1+ year.</p>
        </div>
        <div class="page-actions no-print">
          <button type="button" class="btn btn-primary" data-action="print-plan">${icon('printer')} Print / Save as PDF</button>
          <button type="button" class="btn" data-action="expand-all-days">Expand First 14 Days</button>
        </div>
      </div>

      <!-- Controls Panel -->
      <section class="card no-print">
        <div class="grid-4" style="gap:14px;">
          <div>
            <label class="field-label" for="sch-shift">Exam Shift (${esc(primaryPaper.code)})</label>
            <select class="select" id="sch-shift" data-action="change-shift" ${state.customTargetDate ? 'disabled' : ''}>
              ${shiftInfo.all.map((s) => `
                <option value="${esc(s.shiftCode)}" ${shiftInfo.chosen?.shiftCode === s.shiftCode ? 'selected' : ''}>
                  ${esc(s.shiftCode)} — ${esc(s.dayLabel)} (${esc(s.shift)})
                </option>
              `).join('')}
            </select>
            <div class="text-xs text-muted mt-1">Tentative — confirm on admit card.</div>
          </div>

          <div>
            <label class="field-label" for="sch-custom-date">Custom Target Date (GATE 2028+)</label>
            <div class="flex-row" style="gap:5px;">
              <input type="date" class="input" id="sch-custom-date" value="${esc(state.customTargetDate || '')}" />
              ${state.customTargetDate ? `<button type="button" class="btn btn-sm" data-action="clear-custom-date" title="Reset to GATE 2027 shift">✕</button>` : ''}
            </div>
            <div class="text-xs text-muted mt-1">Leave blank to use official shift date.</div>
          </div>

          <div>
            <label class="field-label" for="sch-mode">Target Mode</label>
            <select class="select" id="sch-mode" data-action="change-target-mode">
              <option value="survival" ${state.targetMode === 'survival' ? 'selected' : ''}>Qualify / Pass Survival (High-ROI)</option>
              <option value="safe" ${state.targetMode === 'safe' ? 'selected' : ''}>Safe Score / Good Rank</option>
              <option value="top" ${state.targetMode === 'top' ? 'selected' : ''}>Top Rank (Full Coverage)</option>
            </select>
          </div>

          <div>
            <label class="field-label" for="sch-level">Current Level</label>
            <select class="select" id="sch-level" data-action="change-current-level">
              <option value="beginner" ${state.currentLevel === 'beginner' ? 'selected' : ''}>Beginner (1.3× hrs/topic)</option>
              <option value="intermediate" ${state.currentLevel === 'intermediate' ? 'selected' : ''}>Intermediate (1.0× hrs/topic)</option>
              <option value="revision" ${state.currentLevel === 'revision' ? 'selected' : ''}>Revision Only (0.55× hrs/topic)</option>
            </select>
          </div>
        </div>

        <div class="grid-2 mt-3" style="gap:16px; align-items:center;">
          <div>
            <div class="flex-row justify-between mb-2">
              <label class="field-label mb-0" for="sch-hours">Daily Study Hours</label>
              <span class="mono fw-700" style="color:var(--accent-text);" id="sch-hours-label">${state.dailyHours} hrs / day (${plan.totalAvailHours} total hrs left)</span>
            </div>
            <input type="range" class="range-input" id="sch-hours" min="1" max="12" step="0.5" value="${state.dailyHours}" />
            <div class="flex-row justify-between text-xs text-muted"><span>1h</span><span>4h</span><span>8h</span><span>12h</span></div>
          </div>

          <div class="flex-row justify-between flex-wrap" style="background:var(--bg-surface-alt); padding:10px 12px; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
            <label class="flex-row text-sm fw-600" style="cursor:pointer;">
              <input type="checkbox" id="sch-retired-toggle" ${state.includeRetiredInPlan ? 'checked' : ''} style="accent-color:var(--accent); width:16px; height:16px;" />
              Show Legacy / Retired Topics (${plan.omittedRetiredCount})
            </label>
            <span class="text-xs text-muted">Excluded by default so you don't waste time.</span>
          </div>
        </div>
      </section>

      <!-- Active Bucket Summary & Metrics -->
      <section class="grid-4">
        <div class="stat-mini">
          <div class="stat-mini-label">Remaining Days</div>
          <div class="stat-mini-val">${plan.daysLeft} <span class="text-xs text-muted">days</span></div>
        </div>
        <div class="stat-mini">
          <div class="stat-mini-label">Remaining Workload</div>
          <div class="stat-mini-val">${plan.remainingWorkloadHours} <span class="text-xs text-muted">hrs</span></div>
        </div>
        <div class="stat-mini">
          <div class="stat-mini-label">Projected Coverage</div>
          <div class="stat-mini-val" style="color:${plan.projectedCoveragePct >= 90 ? 'var(--emerald-fg)' : plan.projectedCoveragePct >= 65 ? 'var(--amber-fg)' : 'var(--crimson-fg)'};">${plan.projectedCoveragePct}%</div>
        </div>
        <div class="stat-mini">
          <div class="stat-mini-label">Targeted Pool Done</div>
          <div class="stat-mini-val">${plan.poolDone}/${plan.poolTotal}</div>
        </div>
      </section>

      <div class="alert ${plan.bucket.id === 'emergency' ? 'alert-danger' : plan.bucket.id === 'short' ? 'alert-warning' : 'alert-info'}">
        ${icon('info')}
        <div>
          <strong>${esc(plan.bucket.label)}:</strong> ${esc(plan.bucket.description)}
          ${plan.overflowCount > 0
            ? `<div class="mt-1"><strong>Capacity warning:</strong> ${plan.overflowCount} lower-priority topic(s) exceed your ${plan.totalAvailHours} available hours. Raise daily hours, switch to Survival Mode, or focus on top-ranked days first.</div>`
            : `<div class="mt-1">All targeted remaining topics fit comfortably within your ${plan.daysLeft} days (${plan.totalAvailHours} hrs) with revision/mock buffer.</div>`
          }
          ${plan.dedup.hasSecond ? `<div class="mt-1 text-xs">2nd paper (${esc(secondaryPaper.code)}) deduplicated: GA + ${plan.dedup.dedupedTopics.length} overlapping Maths topic(s) skipped (~${plan.dedup.savedHours}h saved).</div>` : ''}
        </div>
      </div>

      ${plan.cappedPreview ? `<p class="text-xs text-muted">Long-term plan showing first 180 days of daily milestones. Remaining time automatically cycles spaced revision &amp; mocks.</p>` : ''}

      <!-- Day-by-Day Checklist -->
      <section class="stack-sm" aria-label="Day-by-day checklist">
        ${plan.scheduleDays.map((day) => {
          const isOpen = openDays.has(day.dayNum);
          const kindBadge =
            day.kind === 'mock' ? `<span class="badge badge-plum">Mock / PYQ Block</span>`
            : day.kind === 'revision' ? `<span class="badge badge-teal">Revision Cycle</span>`
            : `<span class="badge badge-emerald">${day.items.length} block${day.items.length === 1 ? '' : 's'}</span>`;
          return `
            <div class="day-card">
              <button type="button" class="day-card-head" data-action="toggle-day" data-day="${day.dayNum}" aria-expanded="${isOpen}">
                <div class="flex-row flex-wrap">
                  <span class="mono fw-700" style="color:var(--accent-text);">Day ${day.dayNum}</span>
                  <span class="fw-600 text-sm">${esc(day.dateLabel)}</span>
                  ${kindBadge}
                  <span class="text-sm text-secondary">${esc(day.title)}</span>
                </div>
                <div class="flex-row" style="gap:8px;">
                  <span class="mono text-xs fw-700 text-muted">${day.hours}h</span>
                  ${icon(isOpen ? 'chevronDown' : 'chevronRight')}
                </div>
              </button>
              ${isOpen ? `
                <div class="day-card-body">
                  ${day.note ? `<div class="text-xs text-muted">${esc(day.note)}</div>` : ''}
                  ${day.items.map((it) => {
                    const done = Boolean(completed[it.id]);
                    return `
                      <div class="topic-row ${done ? 'completed' : ''}" style="padding:9px 12px;">
                        <div class="flex-row" style="align-items:flex-start; gap:10px;">
                          <button type="button" class="check-btn ${done ? 'checked' : ''}" data-action="toggle-topic" data-topic-id="${esc(it.id)}" aria-label="Mark ${esc(it.subtopic)} complete">${icon('check')}</button>
                          <div style="flex:1; min-width:0;">
                            <div class="text-sm fw-600">${esc(it.subtopic)}</div>
                            <div class="flex-row flex-wrap mt-1" style="gap:5px;">
                              <span class="badge ${it.isGA ? 'badge-emerald' : it.isSecondary ? 'badge-teal' : 'badge-slate'}">${esc(it.paperCode)}</span>
                              <span class="text-xs text-muted">${esc(it.subject)}</span>
                              ${it.mustDo8of8 && !it.isGA ? `<span class="badge badge-crimson">★ 8/8</span>` : ''}
                              ${it.momentum === 'rising' ? `<span class="badge badge-orange">↑ +${it.momentumPp}pp</span>` : ''}
                            </div>
                          </div>
                          <span class="mono text-xs text-muted" style="white-space:nowrap;">~${it.scaledHours}h</span>
                        </div>
                      </div>
                    `;
                  }).join('')}
                  ${day.items.length === 0 ? `<div class="text-sm text-secondary">Follow the note above — log mistakes inside Syllabus topic notes so weak areas resurface on your next mock cycle.</div>` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </section>

      <div class="text-xs text-muted">
        Target Date Used: <strong>${esc(formatShortDate(plan.targetIso))}</strong> · ${esc(meta.disclaimer)}
      </div>
    </div>
  `;
}
