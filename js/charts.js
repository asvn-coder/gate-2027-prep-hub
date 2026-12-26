/* Lightweight Inline SVG & CSS Data Visualizations (Zero CDN Dependencies) */

import { esc } from './utils.js';

export function renderProgressRing({ pct, frac, title, sub, strokeColor = 'var(--accent)', id = '' }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 40;
  const c = 2 * Math.PI * r;
  const offset = c - (safePct / 100) * c;
  return `
    <div class="ring-card" ${id ? `id="${esc(id)}"` : ''}>
      <div class="ring-wrap">
        <svg class="ring-svg" viewBox="0 0 96 96" role="img" aria-label="${esc(title)}: ${safePct}%">
          <circle class="ring-track" cx="48" cy="48" r="${r}" />
          <circle
            class="ring-progress"
            cx="48"
            cy="48"
            r="${r}"
            stroke="${strokeColor}"
            stroke-dasharray="${c.toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
          />
        </svg>
        <div class="ring-center">
          <span class="ring-pct">${safePct}%</span>
          ${frac ? `<span class="ring-frac">${esc(frac)}</span>` : ''}
        </div>
      </div>
      <div class="ring-title">${esc(title)}</div>
      ${sub ? `<div class="ring-sub">${esc(sub)}</div>` : ''}
    </div>
  `;
}

export function renderLevelDistributionChart(levelDistribution) {
  if (!levelDistribution || !levelDistribution.length) {
    return `<p class="text-sm text-muted">No PYQ frequency distribution available for this branch yet.</p>`;
  }
  const total = levelDistribution.reduce((s, d) => s + (d.count || 0), 0) || 1;
  const colorMap = {
    crimson: 'var(--crimson-solid)',
    amber: 'var(--amber-solid)',
    teal: 'var(--teal-solid)',
    slate: 'var(--slate-solid)',
    muted: 'var(--gray-solid)',
  };

  // Inline SVG donut
  const r = 52;
  const circ = 2 * Math.PI * r;
  let running = 0;
  const slices = levelDistribution
    .filter((d) => d.count > 0)
    .map((d) => {
      const len = (d.count / total) * circ;
      const dashOffset = -running;
      running += len;
      return `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${colorMap[d.color] || 'var(--accent)'}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}" />`;
    })
    .join('');

  const bars = levelDistribution
    .map((d) => {
      const w = Math.round((d.count / total) * 100);
      return `
        <div class="stack-sm" style="gap:4px;">
          <div class="flex-row justify-between text-xs">
            <span class="flex-row" style="gap:6px;">
              <span class="legend-dot" style="background:${colorMap[d.color] || 'var(--accent)'};"></span>
              <strong>${esc(d.level)}</strong> · ${esc(d.label)}
              <span class="text-muted">(${esc(d.range)})</span>
            </span>
            <span class="mono fw-700">${d.count}</span>
          </div>
          <div class="progress-bar-track" style="height:7px;">
            <div class="progress-bar-fill" style="width:${w}%; background:${colorMap[d.color] || 'var(--accent)'};"></div>
          </div>
          ${d.note ? `<div class="text-xs text-muted">${esc(d.note)}</div>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <div style="display:grid; grid-template-columns:150px minmax(0, 1fr); gap:18px; align-items:center;" class="donut-layout">
      <div style="position:relative; width:140px; height:140px; margin:0 auto;">
        <svg viewBox="0 0 140 140" style="width:140px; height:140px; transform:rotate(-90deg);" role="img" aria-label="Level distribution donut chart">
          <circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--bg-surface-alt)" stroke-width="20" />
          ${slices}
        </svg>
        <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center;">
          <span style="font-size:1.45rem; font-weight:800;" class="tabular">${total}</span>
          <span class="text-xs text-muted">Subtopics</span>
        </div>
      </div>
      <div class="stack-sm">${bars}</div>
    </div>
  `;
}

export function renderMomentumChart(topics) {
  const rising = topics
    .filter((t) => t.momentum === 'rising' && typeof t.momentumPp === 'number')
    .sort((a, b) => b.momentumPp - a.momentumPp);
  const cooling = topics
    .filter((t) => t.momentum === 'cooling' && typeof t.momentumPp === 'number')
    .sort((a, b) => a.momentumPp - b.momentumPp);

  if (!rising.length && !cooling.length) {
    return `<p class="text-sm text-muted">No momentum delta data available for this branch yet.</p>`;
  }

  const maxAbs = Math.max(
    ...rising.map((t) => Math.abs(t.momentumPp)),
    ...cooling.map((t) => Math.abs(t.momentumPp)),
    55
  );

  const renderGroup = (items, cls) =>
    items
      .map((t) => {
        const halfPct = Math.round((Math.abs(t.momentumPp) / maxAbs) * 48);
        const sign = t.momentumPp > 0 ? `+${t.momentumPp}pp` : `${t.momentumPp}pp`;
        const valColor = cls === 'rising' ? 'var(--orange-fg)' : 'var(--slate-fg)';
        const shortName = t.subtopic.split(':')[0].split('(')[0].trim();
        return `
          <div class="momentum-row" title="${esc(t.subtopic)} — ${esc(t.tag)}">
            <span class="momentum-label">#${t.rank} ${esc(shortName)}</span>
            <div class="momentum-track">
              <div class="momentum-center-line"></div>
              <div class="momentum-bar ${cls}" style="width:${halfPct}%;"></div>
            </div>
            <span class="momentum-val" style="color:${valColor};">${sign}</span>
          </div>
        `;
      })
      .join('');

  return `
    <div class="stack-sm">
      <div class="flex-row justify-between text-xs text-muted mb-2">
        <span>← Cooling Active (2022–26 vs 2010–20)</span>
        <span>Rising Momentum →</span>
      </div>
      <div class="text-xs fw-700" style="color:var(--orange-fg);">Top ${rising.length} Rising Subtopics</div>
      ${renderGroup(rising, 'rising')}
      <div class="text-xs fw-700 mt-2" style="color:var(--slate-fg);">Top ${cooling.length} Cooling Active Subtopics</div>
      ${renderGroup(cooling, 'cooling')}
    </div>
  `;
}

export function renderSubjectHeatmap(subjects) {
  if (!subjects || !subjects.length) {
    return `<p class="text-sm text-muted">No subject breakdown available.</p>`;
  }
  return `
    <div class="heatmap-grid">
      ${subjects
        .map((s) => {
          const pct = s.activeTotal > 0 ? Math.round((s.activeDone / s.activeTotal) * 100) : 0;
          const isRetired = s.status === 'retired';
          let bg = 'var(--bg-surface-alt)';
          if (isRetired) bg = 'var(--gray-bg)';
          else if (pct >= 100) bg = 'var(--emerald-bg)';
          else if (pct >= 60) bg = 'hsla(154, 62%, 44%, 0.14)';
          else if (pct >= 25) bg = 'var(--amber-bg)';
          else if (s.l1Count >= 3) bg = 'var(--crimson-bg)';
          return `
            <div class="heatmap-cell" style="background:${bg};">
              <div class="heatmap-subj" title="${esc(s.name)}">${esc(s.id)}</div>
              <div class="heatmap-count">${isRetired ? `${s.total} retired` : `${s.activeDone}/${s.activeTotal} done (${pct}%)`}</div>
              <div class="text-xs text-muted">${s.l1Count > 0 ? `${s.l1Count} L1 core` : isRetired ? 'Skip' : `${s.total} topics`}</div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}
