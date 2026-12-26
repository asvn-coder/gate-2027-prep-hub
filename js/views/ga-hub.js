/* General Aptitude (15 Marks) & Free Hinglish YouTube Reasoning Teachers Hub */

import { esc, buildYoutubeSearchUrl } from '../utils.js';
import { icon } from '../icons.js';

export function renderGaHubView(ctx) {
  const { gaData, state, gaLocal } = ctx;
  const subtab = gaLocal.subtab || 'syllabus';
  const completed = state.completedTopics || {};
  const notes = state.notes || {};
  const ytSearch = (gaLocal.ytSearch || '').trim().toLowerCase();
  const partFilter = gaLocal.partFilter || 'ALL';
  const openYtTopic = gaLocal.openYtTopic || null;

  const allGaTopics = (gaData.sections || []).flatMap((s) => s.topics || []);
  const gaDone = allGaTopics.filter((t) => Boolean(completed[t.id])).length;
  const gaPct = allGaTopics.length ? Math.round((gaDone / allGaTopics.length) * 100) : 0;
  const yt = gaData.youtubeHub;

  return `
    <div class="stack-md view-enter">
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">General Aptitude (GA — 15 Marks)</h1>
          <p class="page-subtitle">
            ${esc(gaData.repeatRateLabel)} · ${gaDone}/${allGaTopics.length} subtopics completed (${gaPct}%)
          </p>
        </div>
        <div class="subtabs no-print" role="tablist" aria-label="General Aptitude sections">
          <button type="button" class="subtab ${subtab === 'syllabus' ? 'active' : ''}" data-action="set-ga-subtab" data-subtab="syllabus" role="tab" aria-selected="${subtab === 'syllabus'}">Official GA Syllabus</button>
          <button type="button" class="subtab ${subtab === 'youtube' ? 'active' : ''}" data-action="set-ga-subtab" data-subtab="youtube" role="tab" aria-selected="${subtab === 'youtube'}">Reasoning YouTube Hub (30 Topics)</button>
        </div>
      </div>

      ${subtab === 'syllabus' ? renderGaSyllabus(gaData, completed, notes, gaPct, gaDone, allGaTopics.length) : renderYoutubeHub(yt, ytSearch, partFilter, openYtTopic)}
    </div>
  `;
}

function renderGaSyllabus(gaData, completed, notes, gaPct, gaDone, gaTotal) {
  return `
    <div class="stack-md">
      <div class="alert alert-success">
        ${icon('shield')}
        <div>
          <strong>Highest-ROI Guaranteed Section:</strong> ${esc(gaData.note)}
        </div>
      </div>

      <div class="card card-compact">
        <div class="flex-row justify-between mb-2">
          <span class="fw-700 text-sm">GA Mastery Progress</span>
          <span class="mono fw-700 text-sm" style="color:var(--emerald-fg);">${gaDone}/${gaTotal} (${gaPct}%)</span>
        </div>
        <div class="progress-bar-track" style="height:10px;">
          <div class="progress-bar-fill emerald" style="width:${gaPct}%;"></div>
        </div>
      </div>

      <div class="grid-2">
        ${(gaData.sections || []).map((sec) => {
          const secDone = sec.topics.filter((t) => Boolean(completed[t.id])).length;
          const secPct = sec.topics.length ? Math.round((secDone / sec.topics.length) * 100) : 0;
          return `
            <section class="card">
              <div class="card-header">
                <div>
                  <h2 class="card-title">${esc(sec.name)}</h2>
                  <p class="card-desc">${esc(sec.practiceNote)}</p>
                </div>
                <span class="badge ${secPct === 100 ? 'badge-emerald' : 'badge-slate'}">${secDone}/${sec.topics.length}</span>
              </div>
              <div class="progress-bar-track mb-2" style="height:6px;">
                <div class="progress-bar-fill emerald" style="width:${secPct}%;"></div>
              </div>
              <div class="stack-sm">
                ${sec.topics.map((t) => {
                  const done = Boolean(completed[t.id]);
                  const nt = notes[t.id] || '';
                  return `
                    <div class="topic-row ${done ? 'completed' : ''}" style="padding:10px 12px;">
                      <div class="flex-row" style="align-items:flex-start; gap:10px;">
                        <button type="button" class="check-btn ${done ? 'checked' : ''}" data-action="toggle-topic" data-topic-id="${esc(t.id)}" aria-label="Mark ${esc(t.title)} complete">${icon('check')}</button>
                        <div style="flex:1; min-width:0;">
                          <div class="text-sm fw-600">${esc(t.title)}</div>
                          <input type="text" class="input mt-1" style="padding:5px 8px; font-size:0.78rem;" data-ga-note="${esc(t.id)}" value="${esc(nt)}" placeholder="Quick note / practice link / formula…" aria-label="Note for ${esc(t.title)}" />
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderYoutubeHub(yt, ytSearch, partFilter, openYtTopic) {
  const parts = yt.parts || [];
  let visibleCount = 0;

  const renderedParts = parts
    .filter((p) => partFilter === 'ALL' || p.id === partFilter)
    .map((p) => {
      const matched = p.topics.filter((t) => {
        if (!ytSearch) return true;
        return `${t.name} ${t.teachers.join(' ')} ${p.title}`.toLowerCase().includes(ytSearch);
      });
      if (!matched.length) return '';
      visibleCount += matched.length;
      return `
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">
                ${icon('youtube')} ${esc(p.title)}
                ${p.highlightSpatial ? `<span class="badge badge-plum">Spatial Aptitude Relevance</span>` : ''}
              </h2>
              <p class="card-desc">${esc(p.gateRelevance)} · ${matched.length} topic${matched.length === 1 ? '' : 's'}</p>
            </div>
          </div>

          <div class="stack-sm">
            ${matched.map((t, idx) => {
              const isOpen = openYtTopic === t.id || Boolean(ytSearch) || idx === 0 && !openYtTopic && p.id === 'yt-part-1';
              return `
                <div class="accordion-item">
                  <button type="button" class="accordion-trigger" data-action="toggle-yt-topic" data-yt-id="${esc(t.id)}" aria-expanded="${isOpen}">
                    <span>${esc(t.name)} <span class="text-xs text-muted fw-600">· ${t.teachers.length} free teachers</span></span>
                    ${icon(isOpen ? 'chevronDown' : 'chevronRight')}
                  </button>
                  ${isOpen ? `
                    <div class="accordion-body">
                      <div class="flex-row flex-wrap" style="gap:8px;">
                        ${t.teachers.map((teacher) => {
                          const { query, url } = buildYoutubeSearchUrl(t.name, teacher);
                          return `
                            <div class="flex-row" style="gap:4px;">
                              <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="teacher-chip" title="Search YouTube: ${esc(query)}">
                                ${icon('youtube')} <span>${esc(teacher)}</span> ${icon('external')}
                              </a>
                              <button type="button" class="btn btn-sm btn-icon" style="width:28px; height:28px;" data-action="copy-text" data-copy="${esc(query)}" title="Copy query: ${esc(query)}" aria-label="Copy YouTube search query for ${esc(teacher)}">${icon('copy')}</button>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;
    })
    .join('');

  return `
    <div class="stack-md">
      <div class="alert alert-warning">
        ${icon('info')}
        <div>
          <strong>Scope Disclaimer:</strong> ${esc(yt.coverageDisclaimer)}
          <div class="text-xs mt-1">${esc(yt.baseReference)}</div>
        </div>
      </div>

      <!-- 4 Golden Rules Card -->
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('spark')} 4 Golden Rules — Reasoning From Scratch</h2>
          <span class="badge badge-teal mono">${esc(yt.searchTemplate)}</span>
        </div>
        <div class="grid-4" style="gap:10px;">
          ${yt.goldenRules.map((r) => `
            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:11px;">
              <div class="fw-700 text-sm" style="color:var(--accent-text);">Rule ${r.num}: ${esc(r.title)}</div>
              <p class="text-xs text-secondary mt-1 mb-0">${esc(r.detail)}</p>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Search & Part Filter -->
      <div class="card card-compact toolbar no-print">
        <input type="search" class="input" id="yt-search-input" style="max-width:340px;" value="${esc(ytSearch)}" placeholder="Search topic (e.g., Syllogism) or teacher (e.g., Piyush)…" aria-label="Search YouTube reasoning directory" />
        <div class="chip-bar">
          <button type="button" class="chip ${partFilter === 'ALL' ? 'active' : ''}" data-action="set-yt-part" data-part="ALL">All (30)</button>
          <button type="button" class="chip ${partFilter === 'yt-part-1' ? 'active' : ''}" data-action="set-yt-part" data-part="yt-part-1">Part 1: Verbal (20)</button>
          <button type="button" class="chip ${partFilter === 'yt-part-2' ? 'active' : ''}" data-action="set-yt-part" data-part="yt-part-2">Part 2: Analytical (5)</button>
          <button type="button" class="chip ${partFilter === 'yt-part-3' ? 'active' : ''}" data-action="set-yt-part" data-part="yt-part-3">Part 3: Spatial/Visual (5)</button>
        </div>
      </div>

      ${renderedParts || `<div class="card"><p class="text-sm text-muted mb-0">No topics or teachers matched "${esc(ytSearch)}".</p></div>`}
    </div>
  `;
}
