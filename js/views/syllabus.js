/* Syllabus & PYQ Probability Blueprint View (60 CS Subtopics + All 29 Branches + Custom JSON Upload) */

import { esc, getLevelBadgeHtml, getTopicExtraBadges } from '../utils.js';
import { BOOKMARK_TAGS } from '../storage.js';
import { computeDeduplication } from '../scheduler.js';
import { icon } from '../icons.js';

export function renderSyllabusView(ctx) {
  const { meta, primaryPaper, secondaryPaper, state, syllabusLocal } = ctx;
  const isVerifiedCS = primaryPaper.code === 'CS' && primaryPaper.verified;
  const topics = primaryPaper.topics || [];
  const dedup = computeDeduplication(primaryPaper, secondaryPaper);
  const completed = state.completedTopics || {};
  const notes = state.notes || {};
  const bookmarks = state.bookmarks || {};

  const activeFilter = state.ui.activeFilter || 'all';
  const hideRetired = Boolean(state.ui.hideRetired);
  const viewMode = state.ui.syllabusView || 'cards';
  const search = (syllabusLocal.search || '').trim().toLowerCase();
  const subjectFilter = syllabusLocal.subject || 'ALL';
  const sortBy = syllabusLocal.sort || 'rank';
  const expandedNoteId = syllabusLocal.expandedNoteId || null;

  const counts = {
    all: topics.length,
    mustdo: topics.filter((t) => t.mustDo8of8).length,
    l1: topics.filter((t) => t.level === 'L1').length,
    l2: topics.filter((t) => t.level === 'L2').length,
    rising: topics.filter((t) => t.momentum === 'rising').length,
    updated: topics.filter((t) => t.updated2027).length,
    incomplete: topics.filter((t) => !completed[t.id] && t.status !== 'retired').length,
    bookmarked: topics.filter((t) => (bookmarks[t.id] || []).length > 0).length,
  };

  let filtered = topics.filter((t) => {
    if (hideRetired && t.status === 'retired') return false;
    if (subjectFilter !== 'ALL' && t.subject !== subjectFilter) return false;
    if (activeFilter === 'mustdo' && !t.mustDo8of8) return false;
    if (activeFilter === 'l1' && t.level !== 'L1') return false;
    if (activeFilter === 'l2' && t.level !== 'L2') return false;
    if (activeFilter === 'rising' && t.momentum !== 'rising') return false;
    if (activeFilter === 'updated' && !t.updated2027) return false;
    if (activeFilter === 'incomplete' && (completed[t.id] || t.status === 'retired')) return false;
    if (activeFilter === 'bookmarked' && !(bookmarks[t.id] || []).length) return false;
    if (search) {
      const hay = `${t.rank} ${t.subject} ${t.subtopic} ${t.tag || ''} ${notes[t.id] || ''} ${(bookmarks[t.id] || []).join(' ')}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (sortBy === 'chance') return (b.chancePercent ?? -1) - (a.chancePercent ?? -1) || a.rank - b.rank;
    if (sortBy === 'subject') return a.subject.localeCompare(b.subject) || a.rank - b.rank;
    if (sortBy === 'incomplete') return Number(Boolean(completed[a.id])) - Number(Boolean(completed[b.id])) || a.rank - b.rank;
    return a.rank - b.rank;
  });

  const activeTotal = topics.filter((t) => t.status !== 'retired').length;
  const activeDone = topics.filter((t) => t.status !== 'retired' && completed[t.id]).length;

  const suggestedPairs = meta.twoPaperRules?.suggestedPairs?.[state.primaryBranch] || [];

  const filterChips = [
    { id: 'all', label: 'All', count: counts.all },
    ...(isVerifiedCS ? [
      { id: 'mustdo', label: 'Must-Do 8/8', count: counts.mustdo },
      { id: 'l1', label: 'L1 Core', count: counts.l1 },
      { id: 'l2', label: 'L2 Very High', count: counts.l2 },
      { id: 'rising', label: 'Rising ↑', count: counts.rising },
    ] : []),
    { id: 'updated', label: '2027 Updated', count: counts.updated },
    { id: 'incomplete', label: 'Incomplete', count: counts.incomplete },
    { id: 'bookmarked', label: 'Tagged', count: counts.bookmarked },
  ];

  return `
    <div class="stack-md view-enter">
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">${esc(primaryPaper.code)} — Syllabus &amp; PYQ Blueprint</h1>
          <p class="page-subtitle">
            ${activeDone}/${activeTotal} active topics completed · ${esc(primaryPaper.markSplit?.label || '')}
          </p>
        </div>
        <div class="page-actions no-print">
          ${isVerifiedCS
            ? `<button type="button" class="btn" data-action="open-verification">${icon('shield')} Source Audit (17 PDFs)</button>`
            : `<button type="button" class="btn btn-primary" data-action="open-upload-json">${icon('upload')} Upload Branch PYQ JSON</button>`
          }
          ${state.customPapers?.[primaryPaper.code]
            ? `<button type="button" class="btn btn-danger btn-sm" data-action="clear-custom-paper" data-code="${esc(primaryPaper.code)}">Restore Default Template</button>`
            : ''
          }
        </div>
      </div>

      <!-- Optional 2nd Paper Combination & Auto-Deduplication Card -->
      <div class="card card-compact">
        <div class="grid-2" style="gap:12px; align-items:end;">
          <div>
            <label class="field-label" for="syl-primary-branch">Primary Test Paper (All 30 Official Papers)</label>
            <select class="select" id="syl-primary-branch" data-action="change-primary-branch">
              ${meta.papers.map((p) => `
                <option value="${esc(p.code)}" ${p.code === state.primaryBranch ? 'selected' : ''}>
                  ${esc(p.code)} — ${esc(p.name)}${p.flagship ? ' [FLAGSHIP — VERIFIED]' : p.newIn2027 ? ' [NEW 2027]' : ''}
                </option>
              `).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="syl-secondary-branch">Optional 2nd Paper (Auto-Deduplicates Common GA &amp; Maths)</label>
            <select class="select" id="syl-secondary-branch" data-action="change-secondary-branch">
              <option value="">None (Single Paper Focus)</option>
              ${meta.papers.filter((p) => p.code !== state.primaryBranch).map((p) => `
                <option value="${esc(p.code)}" ${p.code === state.secondaryBranch ? 'selected' : ''}>
                  ${esc(p.code)} — ${esc(p.shortName)}${suggestedPairs.includes(p.code) ? ' ★ Suggested Pair' : ''}
                </option>
              `).join('')}
            </select>
          </div>
        </div>
        ${dedup.hasSecond ? `
          <div class="alert alert-info mt-2" style="padding:8px 11px;">
            ${icon('layers')}
            <div>
              <strong>Deduplicated Common Sections (${esc(primaryPaper.code)} + ${esc(secondaryPaper.code)}):</strong>
              GA (15 marks) counted once${dedup.dedupedTopics.length ? ` · ${dedup.dedupedTopics.length} overlapping Maths topic(s): ${dedup.dedupedTopics.map((d) => esc(d.subtopic)).join(', ')}` : ' · Check official combination matrix on gate2027.iitm.ac.in'}.
            </div>
          </div>
        ` : `<p class="text-xs text-muted mt-2 mb-0">${esc(meta.twoPaperRules.commonDeduplicationNote)}</p>`}
      </div>

      <!-- CS 2027 Syllabus Revision Summary / Honesty Notice -->
      ${isVerifiedCS ? `
        <div class="alert alert-purple">
          ${icon('spark')}
          <div>
            <strong>CS 2027 Official Syllabus Revision Summary:</strong>
            ${esc(primaryPaper.syllabusRevision2027.summary)}
            <span class="text-xs" style="display:block; margin-top:4px; opacity:0.9;">
              <strong>Note:</strong> ${esc(primaryPaper.honestyNote)}
            </span>
          </div>
        </div>
      ` : `
        <div class="alert alert-warning">
          ${icon('alert')}
          <div>
            <strong>${esc(primaryPaper.dataBadge)}:</strong> ${esc(primaryPaper.honestyNote)}
            ${primaryPaper.optionalParts?.length ? `<div class="mt-1 text-xs"><strong>Optional / Part Choices:</strong> ${esc(primaryPaper.optionalParts.join(' · '))}</div>` : ''}
          </div>
        </div>
      `}

      <!-- Multi-Facet Filter Pills + Search + Sort -->
      <div class="card card-compact stack-sm no-print">
        <div class="chip-bar" role="group" aria-label="Filter syllabus topics">
          ${filterChips.map((c) => `
            <button type="button" class="chip ${activeFilter === c.id ? 'active' : ''}" data-action="set-filter" data-filter="${c.id}">
              ${esc(c.label)} <span class="chip-count">${c.count}</span>
            </button>
          `).join('')}
          ${isVerifiedCS ? `
            <button type="button" class="chip ${hideRetired ? 'active' : ''}" data-action="toggle-hide-retired" aria-pressed="${hideRetired}">
              ${hideRetired ? '✓ Hiding Retired' : 'Hide Retired (3)'}
            </button>
          ` : ''}
        </div>

        <div class="toolbar">
          <div style="flex:1; min-width:200px; max-width:360px;">
            <input type="search" class="input" id="syl-search-input" placeholder="Search topic, rank, note, or tag…" value="${esc(syllabusLocal.search || '')}" aria-label="Search syllabus topics" />
          </div>
          <div class="toolbar-group">
            <select class="select" id="syl-subject-filter" style="width:auto; min-width:150px;" aria-label="Filter by subject">
              <option value="ALL">All Subjects (${(primaryPaper.subjects || []).length})</option>
              ${(primaryPaper.subjects || []).map((s) => `
                <option value="${esc(s.id)}" ${subjectFilter === s.id ? 'selected' : ''}>${esc(s.id)}</option>
              `).join('')}
            </select>
            <select class="select" id="syl-sort-select" style="width:auto;" aria-label="Sort topics">
              <option value="rank" ${sortBy === 'rank' ? 'selected' : ''}>Sort: Rank</option>
              ${isVerifiedCS ? `<option value="chance" ${sortBy === 'chance' ? 'selected' : ''}>Sort: Chance % ↓</option>` : ''}
              <option value="subject" ${sortBy === 'subject' ? 'selected' : ''}>Sort: Subject</option>
              <option value="incomplete" ${sortBy === 'incomplete' ? 'selected' : ''}>Sort: Incomplete First</option>
            </select>
            <div class="subtabs" role="group" aria-label="View mode">
              <button type="button" class="subtab ${viewMode === 'cards' ? 'active' : ''}" data-action="set-syllabus-view" data-mode="cards">Cards</button>
              <button type="button" class="subtab ${viewMode === 'table' ? 'active' : ''}" data-action="set-syllabus-view" data-mode="table">Table</button>
            </div>
          </div>
        </div>
      </div>

      <div class="text-xs text-muted flex-row justify-between">
        <span>Showing <strong>${filtered.length}</strong> of ${topics.length} subtopics</span>
        ${isVerifiedCS ? `<span>Denominator: 20 unique audited sets (2010–2026; 2015, 2017, 2021 missing)</span>` : ''}
      </div>

      <!-- Topics List (Cards or Table) -->
      ${filtered.length === 0 ? `
        <div class="card" style="text-align:center; padding:32px;">
          <p class="fw-600 mb-0">No topics match your current filter.</p>
          <button type="button" class="btn btn-sm mt-2" data-action="reset-syllabus-filters">Clear Filters</button>
        </div>
      ` : viewMode === 'table' ? renderTableView(filtered, completed, bookmarks, notes, isVerifiedCS) : renderCardsView(filtered, completed, bookmarks, notes, expandedNoteId, isVerifiedCS)}

      <!-- Accessible Color + Label Legend -->
      <div class="card card-compact">
        <div class="text-xs fw-700 text-muted mb-2">PRIORITY &amp; MOMENTUM LEGEND (Color + Label/Icon for Accessibility)</div>
        <div class="flex-row flex-wrap" style="gap:7px;">
          <span class="badge badge-crimson">● L1 Guaranteed Core (80–100%) / ★ 8/8 Recent</span>
          <span class="badge badge-orange">↑ Rising Momentum (2022–26 +pp)</span>
          <span class="badge badge-amber">◆ L2 Very High (60–79%)</span>
          <span class="badge badge-teal">▲ L3 High-Yield (40–59%)</span>
          <span class="badge badge-slate">↓ Cooling Active / ○ L4 Moderate (20–39%)</span>
          <span class="badge badge-plum">✦ 2027 Syllabus Updated / New</span>
          <span class="badge badge-gray">⛔ Retired / ⏸ Inactive* (0/8 Watchlist)</span>
          <span class="badge badge-emerald">✓ Completed</span>
        </div>
      </div>
    </div>
  `;
}

function renderCardsView(topics, completed, bookmarks, notes, expandedNoteId, isVerifiedCS) {
  return `
    <div class="stack-sm">
      ${topics.map((t) => {
        const isDone = Boolean(completed[t.id]);
        const isRet = t.status === 'retired';
        const tags = bookmarks[t.id] || [];
        const noteText = notes[t.id] || '';
        const isOpen = expandedNoteId === t.id;
        return `
          <article class="topic-row ${isDone ? 'completed' : ''} ${isRet ? 'retired' : ''}" data-topic-card="${esc(t.id)}">
            <div class="topic-row-main">
              <button
                type="button"
                class="check-btn ${isDone ? 'checked' : ''}"
                data-action="toggle-topic"
                data-topic-id="${esc(t.id)}"
                aria-pressed="${isDone}"
                aria-label="Mark ${esc(t.subtopic)} as ${isDone ? 'incomplete' : 'completed'}"
              >${icon('check')}</button>

              <span class="topic-rank">#${t.rank}</span>

              <div class="topic-body">
                <div class="topic-name">${esc(t.subtopic)}</div>
                <div class="topic-meta">
                  <span class="badge badge-slate" style="font-weight:600;">${esc(t.subject)}</span>
                  ${getLevelBadgeHtml(t)}
                  ${getTopicExtraBadges(t, isDone)}
                  ${tags.map((tg) => `<span class="badge badge-teal">🏷 ${esc(tg)}</span>`).join('')}
                </div>
                ${t.tag ? `<div class="text-xs text-muted mt-1">${esc(t.tag)}</div>` : ''}
                ${noteText && !isOpen ? `<div class="text-xs text-secondary mt-1" style="background:var(--bg-surface-alt); padding:4px 8px; border-radius:6px;">📝 ${esc(noteText)}</div>` : ''}
              </div>

              <div class="topic-right">
                ${isVerifiedCS && typeof t.chancePercent === 'number' ? `
                  <div style="text-align:right;">
                    <div class="chance-pill">${t.chancePercent}% chance</div>
                    <div class="topic-hits-sub">${t.hits}/${t.denominator || 20} sets</div>
                  </div>
                ` : `
                  <div class="text-xs text-muted">~${t.estHours || 4}h est.</div>
                `}
                <div class="topic-actions-inline no-print">
                  <button
                    type="button"
                    class="btn btn-sm btn-icon"
                    data-action="toggle-note-drawer"
                    data-topic-id="${esc(t.id)}"
                    title="Notes & Bookmark Tags"
                    aria-label="Edit notes and tags for ${esc(t.subtopic)}"
                    aria-expanded="${isOpen}"
                  >${icon(noteText || tags.length ? 'bookmark' : 'note')}</button>
                </div>
              </div>
            </div>

            ${isOpen ? `
              <div class="topic-note-drawer no-print">
                <div class="flex-row flex-wrap" style="gap:6px;">
                  <span class="text-xs fw-600 text-muted">Tags:</span>
                  ${BOOKMARK_TAGS.map((tg) => {
                    const active = tags.includes(tg);
                    return `<button type="button" class="chip ${active ? 'active' : ''}" style="padding:3px 9px; font-size:0.72rem;" data-action="toggle-tag" data-topic-id="${esc(t.id)}" data-tag="${esc(tg)}">${active ? '✓ ' : ''}${esc(tg)}</button>`;
                  }).join('')}
                </div>
                <label class="sr-only" for="note-ta-${esc(t.id)}">Personal study note</label>
                <textarea class="textarea" id="note-ta-${esc(t.id)}" data-note-input="${esc(t.id)}" placeholder="Add key formula, PYQ trap, mistake log, or YouTube timestamp…">${esc(noteText)}</textarea>
                <div class="flex-row justify-between">
                  <span class="text-xs text-muted">Saved automatically to browser localStorage</span>
                  <button type="button" class="btn btn-sm btn-primary" data-action="save-note-close" data-topic-id="${esc(t.id)}">Save &amp; Close</button>
                </div>
              </div>
            ` : ''}
          </article>
        `;
      }).join('')}
    </div>
  `;
}

function renderTableView(topics, completed, bookmarks, notes, isVerifiedCS) {
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Done</th>
            <th>Rank</th>
            <th>Subject</th>
            <th>Subtopic</th>
            ${isVerifiedCS ? '<th>Hits / 20</th><th>Chance</th>' : '<th>Est.</th>'}
            <th>Priority &amp; Status</th>
            <th>Tag / Note</th>
          </tr>
        </thead>
        <tbody>
          ${topics.map((t) => {
            const isDone = Boolean(completed[t.id]);
            const isRet = t.status === 'retired';
            const tags = bookmarks[t.id] || [];
            return `
              <tr style="${isRet ? 'opacity:0.65;' : ''}">
                <td>
                  <button type="button" class="check-btn ${isDone ? 'checked' : ''}" data-action="toggle-topic" data-topic-id="${esc(t.id)}" aria-label="Toggle ${esc(t.subtopic)}">${icon('check')}</button>
                </td>
                <td class="mono fw-700">#${t.rank}</td>
                <td><span class="fw-600">${esc(t.subject)}</span></td>
                <td>
                  <div class="fw-600" style="${isRet ? 'text-decoration:line-through;' : ''}">${esc(t.subtopic)}</div>
                  ${t.tag ? `<div class="text-xs text-muted mt-1">${esc(t.tag)}</div>` : ''}
                </td>
                ${isVerifiedCS && typeof t.chancePercent === 'number'
                  ? `<td class="mono">${t.hits}/${t.denominator || 20}</td><td class="mono fw-700">${t.chancePercent}%</td>`
                  : `<td class="mono">~${t.estHours || 4}h</td>`
                }
                <td>
                  <div class="flex-row flex-wrap" style="gap:4px;">
                    ${getLevelBadgeHtml(t)}
                    ${getTopicExtraBadges(t, isDone)}
                  </div>
                </td>
                <td class="text-xs">
                  ${tags.map((tg) => `<span class="badge badge-teal">${esc(tg)}</span>`).join(' ')}
                  ${notes[t.id] ? `<div class="text-muted mt-1">${esc(notes[t.id].slice(0, 70))}${notes[t.id].length > 70 ? '…' : ''}</div>` : ''}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}
