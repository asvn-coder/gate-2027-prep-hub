/* Settings, Offline Backup (Export/Import JSON), PWA Install & Reset View */

import { esc } from '../utils.js';
import { getStorageFootprintKB, STORAGE_KEY } from '../storage.js';
import { icon } from '../icons.js';

export function renderSettingsView(ctx) {
  const { meta, state, pwaState } = ctx;
  const footprint = getStorageFootprintKB();
  const isOnline = navigator.onLine;
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
  const doneCount = Object.keys(state.completedTopics || {}).length;
  const notesCount = Object.values(state.notes || {}).filter(Boolean).length;
  const customCount = Object.keys(state.customPapers || {}).length;

  return `
    <div class="stack-md view-enter">
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Settings, Backup &amp; PWA</h1>
          <p class="page-subtitle">100% browser localStorage — zero accounts, zero servers, zero tracking.</p>
        </div>
      </div>

      <!-- PWA Install & Offline Status -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('install')} Install App &amp; Offline Support</h2>
            <p class="card-desc">Works fully offline after first load via Service Worker caching</p>
          </div>
          <span class="badge ${isOnline ? 'badge-emerald' : 'badge-amber'}">${isOnline ? 'Online' : 'Offline Mode Active'}</span>
        </div>
        <div class="grid-2" style="gap:12px; align-items:center;">
          <div class="stack-sm">
            <div class="text-sm">
              <strong>App Status:</strong> ${isStandalone ? 'Installed (Standalone Mode)' : 'Running in Browser'}
            </div>
            <div class="text-xs text-muted">
              <strong>Service Worker:</strong> ${esc(pwaState.swStatus || 'Registering…')} · <strong>Storage Used:</strong> ${footprint} KB (<code class="mono">${STORAGE_KEY}</code>)
            </div>
          </div>
          <div class="flex-row flex-wrap" style="justify-content:flex-end;">
            <button type="button" class="btn btn-primary" data-action="install-pwa">
              ${icon('install')} ${pwaState.canInstall ? 'Install App Now' : 'Install / Add to Home Screen'}
            </button>
            <button type="button" class="btn" data-action="open-ios-guide">iOS Helper Steps</button>
          </div>
        </div>
      </section>

      <!-- Preferences -->
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${icon('settings')} Study Preferences &amp; Appearance</h2>
        </div>
        <div class="grid-2" style="gap:14px;">
          <div>
            <label class="field-label" for="set-theme">Theme Appearance</label>
            <button type="button" class="btn btn-block" id="set-theme" data-action="toggle-theme">
              ${icon(state.theme === 'dark' ? 'sun' : 'moon')}
              Switch to ${state.theme === 'dark' ? 'Light Mode' : 'Dark Mode'} (Current: ${state.theme === 'dark' ? 'Dark' : 'Light'})
            </button>
          </div>
          <div>
            <label class="field-label" for="set-branch">Primary Branch (All 30 Official Papers)</label>
            <select class="select" id="set-branch" data-action="change-primary-branch">
              ${meta.papers.map((p) => `
                <option value="${esc(p.code)}" ${p.code === state.primaryBranch ? 'selected' : ''}>
                  ${esc(p.code)} — ${esc(p.name)}${p.flagship ? ' [Verified]' : ''}
                </option>
              `).join('')}
            </select>
          </div>
        </div>
      </section>

      <!-- Export / Import Backup -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('download')} Sync Across Laptop &amp; Phone (JSON Backup)</h2>
            <p class="card-desc">Transfer all completed topics (${doneCount}), notes (${notesCount}), bookmarks, streak, settings &amp; uploaded branch JSONs (${customCount}) with zero backend.</p>
          </div>
        </div>
        <div class="flex-row flex-wrap" style="gap:10px;">
          <button type="button" class="btn btn-primary" data-action="export-json">${icon('download')} Export Progress (JSON)</button>
          <label class="btn" for="import-json-replace" style="cursor:pointer;">${icon('upload')} Import JSON (Replace)</label>
          <input type="file" id="import-json-replace" accept="application/json,.json" class="sr-only" data-import-mode="replace" />
          <label class="btn" for="import-json-merge" style="cursor:pointer;">${icon('layers')} Import JSON (Merge)</label>
          <input type="file" id="import-json-merge" accept="application/json,.json" class="sr-only" data-import-mode="merge" />
          <button type="button" class="btn" data-action="print-plan">${icon('printer')} Print / Save as PDF</button>
        </div>
      </section>

      <!-- Custom Branch PYQ JSON -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('upload')} Plug In PYQ Data for Other 29 Branches</h2>
            <p class="card-desc">Drop in an audited JSON file for any branch (EC, EE, ME, CE, DA, etc.) to unlock probability tiers &amp; momentum badges without touching app code.</p>
          </div>
          <button type="button" class="btn" data-action="open-upload-json">${icon('upload')} Upload / View Schema</button>
        </div>
        ${customCount > 0 ? `
          <div class="flex-row flex-wrap" style="gap:8px;">
            ${Object.keys(state.customPapers).map((c) => `
              <span class="badge badge-emerald">${esc(c)} (Custom Uploaded)
                <button type="button" style="background:none; border:none; padding:0 0 0 4px; color:inherit; font-weight:800;" data-action="clear-custom-paper" data-code="${esc(c)}" title="Remove custom ${esc(c)} data">✕</button>
              </span>
            `).join('')}
          </div>
        ` : `<div class="text-xs text-muted">No custom branch PYQ JSONs uploaded yet. CS is pre-loaded with verified 2010–2026 data.</div>`}
      </section>

      <!-- Source Verification & Danger Zone -->
      <section class="grid-2">
        <div class="card">
          <h2 class="card-title">${icon('shield')} Data Verification &amp; Honesty</h2>
          <p class="text-sm text-secondary mt-1">Inspect the complete audit trail behind the CS 2010–2026 frequency dataset (17 PDFs, 680 pages, 19.8 MB, 1,300 unique Qs).</p>
          <button type="button" class="btn mt-2" data-action="open-verification">${icon('shield')} Open Source Verification</button>
        </div>

        <div class="card">
          <h2 class="card-title" style="color:var(--crimson-fg);">${icon('trash')} Reset Progress</h2>
          <p class="text-sm text-secondary mt-1">Permanently wipe all saved checkboxes, notes, tags, streak, and preferences from this browser. Export a JSON backup first!</p>
          <button type="button" class="btn btn-danger mt-2" data-action="open-reset-modal">${icon('trash')} Reset Progress</button>
        </div>
      </section>
    </div>
  `;
}
