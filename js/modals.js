/* Modals: Global Search (Ctrl+K), Source Verification Audit, Reset Confirm, iOS Guide, Branch JSON Uploader */

import { esc } from './utils.js';
import { icon } from './icons.js';

export function buildGlobalSearchResults(query, { meta, primaryPaper, gaData, careerData }) {
  const q = (query || '').trim().toLowerCase();
  const results = [];

  if (!q) {
    return [
      { kind: 'Action', title: 'CS Verified Syllabus (60 Subtopics)', sub: 'Open Syllabus Blueprint', route: 'syllabus' },
      { kind: 'Action', title: 'Time-Adaptive Study Scheduler', sub: 'Auto-plan by days left & daily hours', route: 'scheduler' },
      { kind: 'Action', title: 'General Aptitude + 30 Reasoning Teachers', sub: 'Free Hinglish YouTube Hub', route: 'ga' },
      { kind: 'Action', title: 'Last 15 Years Archive + Local PDF Reader', sub: 'CS 17-PDF inventory & offline viewer', route: 'archive' },
      { kind: 'Action', title: 'Career & Govt Jobs Hub', sub: '15 exams + 4 overlapping tracks', route: 'career' },
    ];
  }

  for (const t of primaryPaper?.topics || []) {
    if (`#${t.rank} ${t.subject} ${t.subtopic} ${t.tag || ''}`.toLowerCase().includes(q)) {
      results.push({
        kind: `${primaryPaper.code} #${t.rank}`,
        title: t.subtopic,
        sub: `${t.subject}${typeof t.chancePercent === 'number' ? ` · ${t.chancePercent}% (${t.hits}/20)` : ''}`,
        route: 'syllabus',
        searchSeed: t.subtopic.split(':')[0],
      });
    }
  }

  for (const p of meta.papers || []) {
    if (`${p.code} ${p.name} ${p.shortName} ${(p.aliases || []).join(' ')} ${p.optionalParts?.join(' ') || ''}`.toLowerCase().includes(q)) {
      results.push({
        kind: 'Paper',
        title: `${p.code} — ${p.name}`,
        sub: p.markSplit?.label || '',
        action: 'switch-branch',
        code: p.code,
      });
    }
  }

  for (const sec of gaData?.sections || []) {
    for (const t of sec.topics || []) {
      if (`${sec.name} ${t.title}`.toLowerCase().includes(q)) {
        results.push({ kind: 'GA', title: t.title, sub: sec.name, route: 'ga', gaTab: 'syllabus' });
      }
    }
  }

  for (const part of gaData?.youtubeHub?.parts || []) {
    for (const t of part.topics || []) {
      if (`${t.name} ${t.teachers.join(' ')}`.toLowerCase().includes(q)) {
        results.push({ kind: 'Reasoning YT', title: t.name, sub: `${part.title} · ${t.teachers[0]}`, route: 'ga', gaTab: 'youtube', ytSeed: t.name });
      }
    }
  }

  for (const ex of careerData?.exams || []) {
    if (`${ex.name} ${ex.group} ${ex.pattern}`.toLowerCase().includes(q)) {
      results.push({ kind: 'Career', title: ex.name, sub: `${ex.group} · ${ex.frequency}`, route: 'career' });
    }
  }

  return results.slice(0, 28);
}

export function renderModal(activeModal, ctx) {
  if (!activeModal) return '';

  if (activeModal.type === 'search') {
    const hits = buildGlobalSearchResults(activeModal.query || '', ctx);
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop" role="dialog" aria-modal="true" aria-label="Global Search">
        <div class="modal-panel">
          <div class="modal-head" style="padding:12px 14px;">
            <div class="flex-row" style="flex:1; gap:9px;">
              ${icon('search')}
              <input type="search" class="input" id="global-search-input" style="border:none; box-shadow:none; padding:4px;" value="${esc(activeModal.query || '')}" placeholder="Search 30 branches, 60 CS topics, GA, YouTube teachers, Govt exams…" autocomplete="off" />
            </div>
            <button type="button" class="btn btn-sm btn-icon" data-action="close-modal" aria-label="Close search">${icon('x')}</button>
          </div>
          <div class="modal-body" id="global-search-results" style="padding:8px 10px;">
            ${renderSearchResultButtons(hits)}
          </div>
          <div class="modal-foot text-muted" style="justify-content:space-between; font-size:0.74rem;">
            <span class="text-muted">Tip: Press <kbd class="kbd-hint" style="margin:0;">Ctrl+K</kbd> or <kbd class="kbd-hint" style="margin:0;">/</kbd> anytime · <kbd class="kbd-hint" style="margin:0;">Esc</kbd> to close</span>
            <span class="text-muted">${hits.length} result${hits.length === 1 ? '' : 's'}</span>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal.type === 'verification') {
    const audit = ctx.csAudit;
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop" role="dialog" aria-modal="true" aria-label="Source Verification Audit">
        <div class="modal-panel wide">
          <div class="modal-head">
            <h2 class="modal-title">${icon('shield')} ${esc(audit?.title || 'CS (2010–2026) Source Verification')}</h2>
            <button type="button" class="btn btn-sm btn-icon" data-action="close-modal" aria-label="Close">${icon('x')}</button>
          </div>
          <div class="modal-body stack-md">
            <div class="alert alert-success">
              ${icon('shield')}
              <div><strong>Audited Primary Dataset:</strong> CS (2010–2026) frequency rankings are grounded strictly in the 17 audited archival PDFs — zero fabricated subject-wise average mark splits.</div>
            </div>
            <div class="grid-4" style="gap:9px;">
              <div class="stat-mini"><div class="stat-mini-label">Archival PDFs</div><div class="stat-mini-val">17</div></div>
              <div class="stat-mini"><div class="stat-mini-label">Total Pages</div><div class="stat-mini-val">680</div></div>
              <div class="stat-mini"><div class="stat-mini-label">Total Size</div><div class="stat-mini-val">19.8 MB</div></div>
              <div class="stat-mini"><div class="stat-mini-label">Unique Qs</div><div class="stat-mini-val">1,300</div></div>
            </div>
            <ul class="text-sm text-secondary stack-sm" style="padding-left:18px; margin:0;">
              <li><strong>Extraction Breakdown:</strong> 13 Text PDFs + 4 Scanned Visual Audits (<strong>2010, 2011, 2019, 2020</strong>).</li>
              <li><strong>Deduplication:</strong> 2013 Booklets A–D deduplicated as <strong>1 unique set</strong>.</li>
              <li><strong>Missing Years Excluded:</strong> <strong>2015, 2017, 2021</strong> → Denominator = <strong>20 unique sets</strong> (20 × 65 = 1,300 unique questions).</li>
              <li><strong>General Aptitude (GA):</strong> Appears in <strong>20/20 sets (15 marks each)</strong> and is tracked separately in the GA Hub.</li>
              <li><strong>Recent Era (2022–2026):</strong> 8 sets (2022, 2023, 2024 S1/S2, 2025 S1/S2, 2026 S1/S2).</li>
              <li><strong>Level Distribution (60 subtopics across 11 subject areas):</strong> L1 = 22 (80–100%), L2 = 21 (60–79%), L3 = 11 (40–59%), L4 = 6 (20–39%, incl. 3 retired + 1 inactive*), L5 = 0. Watchlist (0/8 recent) = 4 subtopics (#56, #57, #59 retired + #60 Complexity Theory inactive*).</li>
            </ul>
            <div class="alert alert-info">
              ${icon('info')}
              <div class="text-xs">${esc(audit?.disclaimer || '')}</div>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn btn-primary" data-action="close-modal">Got it</button>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal.type === 'reset') {
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm Progress Reset">
        <div class="modal-panel" style="max-width:460px;">
          <div class="modal-head">
            <h2 class="modal-title" style="color:var(--crimson-fg);">${icon('alert')} Reset All Progress?</h2>
            <button type="button" class="btn btn-sm btn-icon" data-action="close-modal" aria-label="Close">${icon('x')}</button>
          </div>
          <div class="modal-body stack-sm">
            <p class="text-sm mb-0">This will permanently clear all completed topics, personal notes, bookmark tags, study streak, custom uploaded branch JSONs, and preferences stored in this browser.</p>
            <div class="alert alert-warning">
              ${icon('download')}
              <div class="text-xs">Consider exporting a JSON backup before resetting so you can restore later.</div>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn" data-action="export-json">Export Backup First</button>
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-danger" data-action="confirm-reset">Yes, Reset Everything</button>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal.type === 'ios') {
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop" role="dialog" aria-modal="true" aria-label="Install App on iOS and Android">
        <div class="modal-panel" style="max-width:500px;">
          <div class="modal-head">
            <h2 class="modal-title">${icon('install')} Add GATE 2027 Prep Hub to Home Screen</h2>
            <button type="button" class="btn btn-sm btn-icon" data-action="close-modal" aria-label="Close">${icon('x')}</button>
          </div>
          <div class="modal-body stack-md">
            <div>
              <h3 class="card-title text-sm">iPhone / iPad (Safari)</h3>
              <ol class="text-sm text-secondary mt-1" style="padding-left:20px; margin:0; line-height:1.65;">
                <li>Open this app in <strong>Safari</strong> (iOS does not support install prompts inside in-app browsers).</li>
                <li>Tap the <strong>Share</strong> button (square with upward arrow) at the bottom toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> in the top-right corner. Launch anytime offline!</li>
              </ol>
            </div>
            <div style="border-top:1px solid var(--border-subtle); padding-top:12px;">
              <h3 class="card-title text-sm">Android / Desktop Chrome / Edge</h3>
              <p class="text-sm text-secondary mt-1 mb-0">Tap the browser menu (<strong>⋮</strong>) and choose <strong>Install App</strong> / <strong>Add to Home Screen</strong>, or click the <strong>Install App</strong> button in the header/sidebar when available.</p>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn btn-primary" data-action="close-modal">Done</button>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal.type === 'uploadJson') {
    const sample = JSON.stringify({
      code: ctx.state.primaryBranch,
      name: `${ctx.state.primaryBranch} Custom Audited Pack`,
      verified: true,
      dataBadge: 'Custom Audited PYQ Data',
      topics: [
        {
          id: `${ctx.state.primaryBranch.toLowerCase()}-c-01`,
          rank: 1,
          subject: 'Core Section 1',
          subtopic: 'Example High-Yield Topic',
          hits: 14,
          denominator: 15,
          chancePercent: 93,
          level: 'L1',
          tag: 'Active Core',
          mustDo8of8: true,
          momentum: 'rising',
          momentumPp: 25,
          updated2027: false,
          status: 'active',
          estHours: 4,
        },
      ],
    }, null, 2);
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop" role="dialog" aria-modal="true" aria-label="Upload Branch PYQ JSON">
        <div class="modal-panel wide">
          <div class="modal-head">
            <h2 class="modal-title">${icon('upload')} Upload Branch PYQ JSON (${esc(ctx.state.primaryBranch)})</h2>
            <button type="button" class="btn btn-sm btn-icon" data-action="close-modal" aria-label="Close">${icon('x')}</button>
          </div>
          <div class="modal-body stack-md">
            <p class="text-sm text-secondary mb-0">Plug in audited PYQ frequency JSON for any of the 29 non-CS branches (saved only in your browser localStorage, zero code changes needed).</p>
            <div class="flex-row flex-wrap">
              <label class="btn btn-primary" for="branch-json-file-input" style="cursor:pointer;">${icon('upload')} Select JSON File</label>
              <input type="file" id="branch-json-file-input" accept="application/json,.json" class="sr-only" />
              <button type="button" class="btn" data-action="copy-text" data-copy="${esc(sample)}">${icon('copy')} Copy Sample Schema</button>
            </div>
            <div>
              <div class="field-label">Expected JSON Schema Example</div>
              <pre style="background:var(--bg-surface-alt); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:12px; font-size:0.75rem; overflow-x:auto; margin:0;" class="mono">${esc(sample)}</pre>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn" data-action="close-modal">Close</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

export function renderSearchResultButtons(hits) {
  if (!hits.length) {
    return `<div class="text-sm text-muted" style="padding:18px; text-align:center;">No matches found. Try searching "Pipelining", "DA", "Syllogism", "ISRO", or "RA".</div>`;
  }
  return hits
    .map((h) => `
      <button
        type="button"
        class="search-result-item"
        data-action="pick-search-result"
        data-route="${esc(h.route || '')}"
        data-res-action="${esc(h.action || '')}"
        data-code="${esc(h.code || '')}"
        data-seed="${esc(h.searchSeed || '')}"
        data-ga-tab="${esc(h.gaTab || '')}"
        data-yt-seed="${esc(h.ytSeed || '')}"
      >
        <div style="min-width:0;">
          <div class="text-sm fw-600" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(h.title)}</div>
          <div class="text-xs text-muted">${esc(h.sub)}</div>
        </div>
        <span class="badge badge-slate">${esc(h.kind)}</span>
      </button>
    `)
    .join('');
}
