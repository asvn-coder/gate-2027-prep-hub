/* GATE 2027 Prep Hub — Main App Controller, Router, State & PWA Lifecycle */

import { loadMeta, loadGaCommon, loadCareerExams, loadPaperData, validateCustomPaperJson } from './data-loader.js';
import {
  loadState,
  saveState,
  recordStudyActivity,
  buildExportPayload,
  parseImportPayload,
  resetProgressState,
} from './storage.js';
import { esc, computeCountdown, getShiftInfo, copyText, downloadFile, todayIso } from './utils.js';
import { getTargetDateIso } from './scheduler.js';
import { icon } from './icons.js';
import { renderDashboardView } from './views/dashboard.js';
import { renderSyllabusView } from './views/syllabus.js';
import { renderSchedulerView } from './views/scheduler-view.js';
import { renderGaHubView } from './views/ga-hub.js';
import { renderArchiveView } from './views/archive.js';
import { renderCareerView } from './views/career.js';
import { renderSettingsView } from './views/settings.js';
import { renderModal, buildGlobalSearchResults, renderSearchResultButtons } from './modals.js';

const ROUTES = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'dashboard' },
  { id: 'syllabus', label: 'Syllabus', short: 'Topics', icon: 'book' },
  { id: 'scheduler', label: 'Study Plan', short: 'Plan', icon: 'calendar' },
  { id: 'ga', label: 'GA & YouTube', short: 'GA Hub', icon: 'compass' },
  { id: 'archive', label: 'PYQ Archive', short: 'Archive', icon: 'archive' },
  { id: 'career', label: 'Career Hub', short: 'Jobs', icon: 'briefcase' },
  { id: 'settings', label: 'Settings', short: 'More', icon: 'settings' },
];

const app = {
  route: 'dashboard',
  state: loadState(),
  meta: null,
  gaData: null,
  careerData: null,
  primaryPaper: null,
  secondaryPaper: null,
  csAudit: null,
  activeModal: null,
  syllabusLocal: { search: '', subject: 'ALL', sort: 'rank', expandedNoteId: null },
  schedulerLocal: { openDays: new Set([1, 2, 3]) },
  gaLocal: { subtab: 'syllabus', ytSearch: '', partFilter: 'ALL', openYtTopic: null },
  archiveLocal: { pdfObjectUrl: '', pdfName: '', pdfSizeMB: '' },
  pwaState: { deferredPrompt: null, canInstall: false, swStatus: 'Not supported' },
  countdownTimer: null,
};

function applyTheme() {
  const theme = app.state.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#13161b' : '#1e40af');
}

function showToast(message, duration = 2800) {
  const host = document.getElementById('toast-container');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(message)}</span>`;
  host.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, duration);
}

function parseRouteFromHash() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
  if (ROUTES.some((r) => r.id === raw)) return raw;
  return 'dashboard';
}

function navigate(routeId) {
  if (!ROUTES.some((r) => r.id === routeId)) return;
  app.route = routeId;
  if (window.location.hash !== `#/${routeId}`) {
    window.location.hash = `#/${routeId}`;
  }
  renderApp();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

async function loadSelectedPapers() {
  app.primaryPaper = await loadPaperData(app.state.primaryBranch, app.state.customPapers);
  if (app.state.secondaryBranch && app.state.secondaryBranch !== app.state.primaryBranch) {
    app.secondaryPaper = await loadPaperData(app.state.secondaryBranch, app.state.customPapers);
  } else {
    app.secondaryPaper = null;
  }
  // Ensure selected shift belongs to primary branch
  const shiftInfo = getShiftInfo(app.meta, app.state.primaryBranch, app.state.selectedShift);
  if (shiftInfo.chosen) {
    app.state.selectedShift = shiftInfo.chosen.shiftCode;
  }
}

function renderNavHtml() {
  const sidebarNav = document.getElementById('sidebar-nav');
  const bottomNav = document.getElementById('bottom-nav');
  const activeCount = (app.primaryPaper?.topics || []).filter((t) => t.status !== 'retired').length;
  const doneActive = (app.primaryPaper?.topics || []).filter((t) => t.status !== 'retired' && app.state.completedTopics[t.id]).length;

  if (sidebarNav) {
    sidebarNav.innerHTML = ROUTES.map((r) => {
      const countBadge =
        r.id === 'syllabus' ? `<span class="nav-count">${doneActive}/${activeCount}</span>`
        : r.id === 'career' ? `<span class="nav-count">${(app.careerData?.exams || []).length}</span>`
        : '';
      return `
        <button type="button" class="nav-btn ${app.route === r.id ? 'active' : ''}" data-nav="${r.id}" aria-current="${app.route === r.id ? 'page' : 'false'}">
          ${icon(r.icon)}
          <span>${esc(r.label)}</span>
          ${countBadge}
        </button>
      `;
    }).join('');
  }

  if (bottomNav) {
    bottomNav.innerHTML = ROUTES.map((r) => `
      <button type="button" class="bottom-nav-btn ${app.route === r.id ? 'active' : ''}" data-nav="${r.id}" aria-current="${app.route === r.id ? 'page' : 'false'}">
        ${icon(r.icon)}
        <span>${esc(r.short)}</span>
      </button>
    `).join('');
  }
}

function renderSidebarBranchSelect() {
  const sel = document.getElementById('sidebar-branch-select');
  if (!sel || !app.meta) return;
  sel.innerHTML = app.meta.papers
    .map((p) => `<option value="${esc(p.code)}" ${p.code === app.state.primaryBranch ? 'selected' : ''}>${esc(p.code)} — ${esc(p.shortName)}${p.flagship ? ' ★' : p.newIn2027 ? ' (New)' : ''}</option>`)
    .join('');
}

function updateTopbar() {
  const themeBtn = document.getElementById('topbar-theme-btn');
  if (themeBtn) {
    themeBtn.innerHTML = icon(app.state.theme === 'dark' ? 'sun' : 'moon');
    themeBtn.setAttribute('aria-label', app.state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    themeBtn.setAttribute('title', app.state.theme === 'dark' ? 'Light Mode' : 'Dark Mode');
  }
  const installBtn = document.getElementById('topbar-install-btn');
  if (installBtn) {
    installBtn.innerHTML = `${icon('install')} <span class="install-btn-label">Install</span>`;
  }
  const sidebarInstall = document.getElementById('sidebar-install-btn');
  if (sidebarInstall) {
    sidebarInstall.innerHTML = `${icon('install')} ${app.pwaState.canInstall ? 'Install App' : 'Add to Home Screen'}`;
  }
  const offlineEl = document.getElementById('offline-status');
  if (offlineEl) {
    const online = navigator.onLine;
    offlineEl.innerHTML = `<span class="status-dot ${online ? '' : 'offline'}"></span><span>${online ? 'Ready offline (PWA)' : 'Offline — using cache'}</span>`;
  }
  updateCountdownDom();
}

function updateCountdownDom() {
  if (!app.meta) return;
  const targetIso = getTargetDateIso(app.meta, app.state);
  const cd = computeCountdown(targetIso);
  const chip = document.getElementById('topbar-countdown');
  if (chip) {
    chip.innerHTML = `${esc(app.state.primaryBranch)} · <strong>${cd.days}d ${cd.hours}h</strong> left`;
  }
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-mins');
  const sEl = document.getElementById('cd-secs');
  if (dEl) dEl.textContent = String(cd.days);
  if (hEl) hEl.textContent = String(cd.hours).padStart(2, '0');
  if (mEl) mEl.textContent = String(cd.mins).padStart(2, '0');
  if (sEl) sEl.textContent = String(cd.secs).padStart(2, '0');
}

function renderModalHost() {
  const host = document.getElementById('modal-host');
  if (!host) return;
  host.innerHTML = renderModal(app.activeModal, app);
  if (app.activeModal?.type === 'search') {
    const inp = document.getElementById('global-search-input');
    if (inp) {
      inp.focus();
      const len = inp.value.length;
      inp.setSelectionRange(len, len);
    }
  }
}

function renderApp() {
  const main = document.getElementById('main-content');
  if (!main || !app.meta || !app.primaryPaper) return;

  applyTheme();
  renderNavHtml();
  renderSidebarBranchSelect();
  updateTopbar();

  let html = '';
  switch (app.route) {
    case 'syllabus':
      html = renderSyllabusView(app);
      break;
    case 'scheduler':
      html = renderSchedulerView(app);
      break;
    case 'ga':
      html = renderGaHubView(app);
      break;
    case 'archive':
      html = renderArchiveView(app);
      break;
    case 'career':
      html = renderCareerView(app);
      break;
    case 'settings':
      html = renderSettingsView(app);
      break;
    case 'dashboard':
    default:
      html = renderDashboardView(app);
      break;
  }
  main.innerHTML = html;
  renderModalHost();
}

function toggleTopicCompletion(topicId) {
  if (!topicId) return;
  const wasDone = Boolean(app.state.completedTopics[topicId]);
  if (wasDone) {
    delete app.state.completedTopics[topicId];
    showToast('Marked incomplete');
  } else {
    app.state.completedTopics[topicId] = new Date().toISOString();
    recordStudyActivity(app.state);
    showToast('Completed! Progress & plan updated ✓');
  }
  saveState(app.state);
  renderApp();
}

async function handlePrimaryBranchChange(code) {
  if (!code || code === app.state.primaryBranch) return;
  app.state.primaryBranch = code;
  if (app.state.secondaryBranch === code) app.state.secondaryBranch = '';
  app.state.customTargetDate = '';
  const shiftInfo = getShiftInfo(app.meta, code, '');
  app.state.selectedShift = shiftInfo.chosen?.shiftCode || code;
  app.state.ui.activeFilter = 'all';
  app.syllabusLocal.subject = 'ALL';
  app.syllabusLocal.search = '';
  saveState(app.state);
  await loadSelectedPapers();
  showToast(`Switched to ${code} — ${app.primaryPaper.shortName}`);
  renderApp();
}

async function handleSecondaryBranchChange(code) {
  app.state.secondaryBranch = code || '';
  saveState(app.state);
  await loadSelectedPapers();
  showToast(code ? `Added 2nd paper: ${code} (common GA/Maths deduplicated)` : 'Single paper mode');
  renderApp();
}

function triggerInstallPwa() {
  if (app.pwaState.deferredPrompt) {
    app.pwaState.deferredPrompt.prompt();
    app.pwaState.deferredPrompt.userChoice.then((res) => {
      if (res.outcome === 'accepted') {
        showToast('GATE 2027 Prep Hub installed!');
      }
      app.pwaState.deferredPrompt = null;
      app.pwaState.canInstall = false;
      updateTopbar();
    });
  } else {
    app.activeModal = { type: 'ios' };
    renderModalHost();
  }
}

function exportBackupJson() {
  const payload = buildExportPayload(app.state);
  downloadFile(`gate2027-prep-hub-backup-${todayIso()}.json`, JSON.stringify(payload, null, 2));
  showToast('Exported progress backup JSON');
}

function setupEvents() {
  // Delegated click handler
  document.addEventListener('click', async (e) => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      e.preventDefault();
      navigate(navEl.dataset.nav);
      return;
    }

    const actEl = e.target.closest('[data-action]');
    if (!actEl) return;
    const action = actEl.dataset.action;

    if (action === 'close-modal-backdrop') {
      if (e.target !== actEl) return;
      app.activeModal = null;
      renderModalHost();
      return;
    }

    switch (action) {
      case 'close-modal':
        app.activeModal = null;
        renderModalHost();
        break;
      case 'open-search':
        app.activeModal = { type: 'search', query: '' };
        renderModalHost();
        break;
      case 'open-verification':
        app.activeModal = { type: 'verification' };
        renderModalHost();
        break;
      case 'open-reset-modal':
        app.activeModal = { type: 'reset' };
        renderModalHost();
        break;
      case 'open-ios-guide':
        app.activeModal = { type: 'ios' };
        renderModalHost();
        break;
      case 'open-upload-json':
        app.activeModal = { type: 'uploadJson' };
        renderModalHost();
        break;
      case 'install-pwa':
        triggerInstallPwa();
        break;
      case 'toggle-theme':
        app.state.theme = app.state.theme === 'dark' ? 'light' : 'dark';
        saveState(app.state);
        applyTheme();
        updateTopbar();
        if (app.route === 'settings') renderApp();
        break;
      case 'toggle-topic':
        toggleTopicCompletion(actEl.dataset.topicId);
        break;
      case 'filter-mustdo':
        app.state.ui.activeFilter = 'mustdo';
        saveState(app.state);
        navigate('syllabus');
        break;
      case 'set-filter':
        app.state.ui.activeFilter = actEl.dataset.filter;
        saveState(app.state);
        renderApp();
        break;
      case 'toggle-hide-retired':
        app.state.ui.hideRetired = !app.state.ui.hideRetired;
        saveState(app.state);
        renderApp();
        break;
      case 'set-syllabus-view':
        app.state.ui.syllabusView = actEl.dataset.mode;
        saveState(app.state);
        renderApp();
        break;
      case 'reset-syllabus-filters':
        app.state.ui.activeFilter = 'all';
        app.state.ui.hideRetired = false;
        app.syllabusLocal.search = '';
        app.syllabusLocal.subject = 'ALL';
        saveState(app.state);
        renderApp();
        break;
      case 'toggle-note-drawer': {
        const tid = actEl.dataset.topicId;
        app.syllabusLocal.expandedNoteId = app.syllabusLocal.expandedNoteId === tid ? null : tid;
        renderApp();
        break;
      }
      case 'save-note-close': {
        const tid = actEl.dataset.topicId;
        const ta = document.getElementById(`note-ta-${tid}`);
        if (ta) {
          const val = ta.value.trim();
          if (val) app.state.notes[tid] = val;
          else delete app.state.notes[tid];
          saveState(app.state);
        }
        app.syllabusLocal.expandedNoteId = null;
        showToast('Note saved locally');
        renderApp();
        break;
      }
      case 'toggle-tag': {
        const tid = actEl.dataset.topicId;
        const tg = actEl.dataset.tag;
        const curr = new Set(app.state.bookmarks[tid] || []);
        if (curr.has(tg)) curr.delete(tg);
        else curr.add(tg);
        if (curr.size) app.state.bookmarks[tid] = Array.from(curr);
        else delete app.state.bookmarks[tid];
        saveState(app.state);
        renderApp();
        break;
      }
      case 'set-shift':
        app.state.selectedShift = actEl.dataset.shift;
        app.state.customTargetDate = '';
        saveState(app.state);
        showToast(`Tracking shift ${actEl.dataset.shift}`);
        renderApp();
        break;
      case 'clear-custom-date':
        app.state.customTargetDate = '';
        saveState(app.state);
        renderApp();
        break;
      case 'toggle-day': {
        const d = Number(actEl.dataset.day);
        if (app.schedulerLocal.openDays.has(d)) app.schedulerLocal.openDays.delete(d);
        else app.schedulerLocal.openDays.add(d);
        renderApp();
        break;
      }
      case 'expand-all-days':
        for (let i = 1; i <= 14; i++) app.schedulerLocal.openDays.add(i);
        renderApp();
        break;
      case 'print-plan':
        if (app.route !== 'scheduler') {
          navigate('scheduler');
          setTimeout(() => window.print(), 200);
        } else {
          window.print();
        }
        break;
      case 'set-ga-subtab':
        app.gaLocal.subtab = actEl.dataset.subtab;
        renderApp();
        break;
      case 'set-yt-part':
        app.gaLocal.partFilter = actEl.dataset.part;
        renderApp();
        break;
      case 'toggle-yt-topic': {
        const yid = actEl.dataset.ytId;
        app.gaLocal.openYtTopic = app.gaLocal.openYtTopic === yid ? null : yid;
        renderApp();
        break;
      }
      case 'copy-text':
        try {
          await copyText(actEl.dataset.copy || '');
          showToast('Copied to clipboard');
        } catch (_) {
          showToast('Copy failed — select manually');
        }
        break;
      case 'export-json':
        exportBackupJson();
        break;
      case 'confirm-reset':
        app.state = resetProgressState();
        app.activeModal = null;
        await loadSelectedPapers();
        showToast('All local progress reset');
        renderApp();
        break;
      case 'close-local-pdf':
        if (app.archiveLocal.pdfObjectUrl) {
          URL.revokeObjectURL(app.archiveLocal.pdfObjectUrl);
        }
        app.archiveLocal = { pdfObjectUrl: '', pdfName: '', pdfSizeMB: '' };
        renderApp();
        break;
      case 'clear-custom-paper': {
        const c = actEl.dataset.code;
        if (c && app.state.customPapers[c]) {
          delete app.state.customPapers[c];
          saveState(app.state);
          await loadSelectedPapers();
          showToast(`Restored default template for ${c}`);
          renderApp();
        }
        break;
      }
      case 'pick-search-result': {
        const resAction = actEl.dataset.resAction;
        const route = actEl.dataset.route;
        app.activeModal = null;
        if (resAction === 'switch-branch' && actEl.dataset.code) {
          await handlePrimaryBranchChange(actEl.dataset.code);
          navigate('syllabus');
        } else if (route) {
          if (actEl.dataset.seed) app.syllabusLocal.search = actEl.dataset.seed;
          if (actEl.dataset.gaTab) app.gaLocal.subtab = actEl.dataset.gaTab;
          if (actEl.dataset.ytSeed) app.gaLocal.ytSearch = actEl.dataset.ytSeed;
          navigate(route);
        }
        break;
      }
      default:
        break;
    }
  });

  // Delegated change handler (selects, checkboxes, file inputs, date inputs)
  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'sidebar-branch-select' || t.dataset.action === 'change-primary-branch') {
      await handlePrimaryBranchChange(t.value);
      return;
    }
    if (t.dataset.action === 'change-secondary-branch') {
      await handleSecondaryBranchChange(t.value);
      return;
    }
    if (t.dataset.action === 'change-shift') {
      app.state.selectedShift = t.value;
      saveState(app.state);
      renderApp();
      return;
    }
    if (t.id === 'sch-custom-date') {
      app.state.customTargetDate = t.value || '';
      saveState(app.state);
      renderApp();
      return;
    }
    if (t.dataset.action === 'change-target-mode') {
      app.state.targetMode = t.value;
      saveState(app.state);
      renderApp();
      return;
    }
    if (t.dataset.action === 'change-current-level') {
      app.state.currentLevel = t.value;
      saveState(app.state);
      renderApp();
      return;
    }
    if (t.id === 'sch-hours') {
      app.state.dailyHours = Number(t.value);
      saveState(app.state);
      renderApp();
      return;
    }
    if (t.id === 'sch-retired-toggle') {
      app.state.includeRetiredInPlan = Boolean(t.checked);
      saveState(app.state);
      renderApp();
      return;
    }
    if (t.id === 'syl-subject-filter') {
      app.syllabusLocal.subject = t.value;
      renderApp();
      return;
    }
    if (t.id === 'syl-sort-select') {
      app.syllabusLocal.sort = t.value;
      renderApp();
      return;
    }
    if (t.dataset.careerPref) {
      const key = t.dataset.careerPref;
      app.state.careerPrefs[key] = t.type === 'checkbox' ? t.checked : key === 'minGradPercent' ? Number(t.value) : t.value;
      saveState(app.state);
      renderApp();
      return;
    }
    // Local PDF Reader
    if (t.id === 'local-pdf-picker' && t.files?.[0]) {
      const file = t.files[0];
      if (app.archiveLocal.pdfObjectUrl) URL.revokeObjectURL(app.archiveLocal.pdfObjectUrl);
      app.archiveLocal = {
        pdfObjectUrl: URL.createObjectURL(file),
        pdfName: file.name,
        pdfSizeMB: (file.size / (1024 * 1024)).toFixed(2),
      };
      showToast(`Opened ${file.name} locally`);
      renderApp();
      return;
    }
    // Import Backup JSON
    if (t.dataset.importMode && t.files?.[0]) {
      const mode = t.dataset.importMode;
      try {
        const txt = await t.files[0].text();
        app.state = parseImportPayload(txt, app.state, mode);
        saveState(app.state);
        await loadSelectedPapers();
        showToast(`Backup imported (${mode} mode) ✓`);
        renderApp();
      } catch (err) {
        showToast(`Import failed: ${err.message}`, 4000);
      }
      t.value = '';
      return;
    }
    // Upload custom branch PYQ JSON
    if (t.id === 'branch-json-file-input' && t.files?.[0]) {
      try {
        const txt = await t.files[0].text();
        const obj = JSON.parse(txt);
        const normalized = validateCustomPaperJson(obj, app.state.primaryBranch);
        app.state.customPapers[normalized.code] = normalized;
        app.state.primaryBranch = normalized.code;
        saveState(app.state);
        await loadSelectedPapers();
        app.activeModal = null;
        showToast(`Loaded custom PYQ JSON for ${normalized.code} (${normalized.topics.length} topics)!`);
        navigate('syllabus');
      } catch (err) {
        showToast(`Invalid branch JSON: ${err.message}`, 4500);
      }
      t.value = '';
    }
  });

  // Live input handlers (keep focus smooth without full-page blowup!)
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'global-search-input') {
      app.activeModal.query = t.value;
      const box = document.getElementById('global-search-results');
      if (box) {
        box.innerHTML = renderSearchResultButtons(buildGlobalSearchResults(t.value, app));
      }
      return;
    }
    if (t.id === 'sch-hours') {
      const lbl = document.getElementById('sch-hours-label');
      if (lbl) lbl.textContent = `${t.value} hrs / day`;
      return;
    }
    if (t.id === 'syl-search-input') {
      app.syllabusLocal.search = t.value;
      const pos = t.selectionStart;
      renderApp();
      const next = document.getElementById('syl-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
      return;
    }
    if (t.id === 'yt-search-input') {
      app.gaLocal.ytSearch = t.value;
      const pos = t.selectionStart;
      renderApp();
      const next = document.getElementById('yt-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
      return;
    }
    if (t.dataset.noteInput) {
      const tid = t.dataset.noteInput;
      const val = t.value;
      if (val.trim()) app.state.notes[tid] = val;
      else delete app.state.notes[tid];
      saveState(app.state);
      return;
    }
    if (t.dataset.gaNote) {
      const tid = t.dataset.gaNote;
      const val = t.value;
      if (val.trim()) app.state.notes[tid] = val;
      else delete app.state.notes[tid];
      saveState(app.state);
    }
  });

  // Keyboard shortcuts: Ctrl/Cmd+K or "/" opens search, Escape closes modals
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      app.activeModal = { type: 'search', query: '' };
      renderModalHost();
      return;
    }
    if (e.key === '/' && !isEditing && !app.activeModal) {
      e.preventDefault();
      app.activeModal = { type: 'search', query: '' };
      renderModalHost();
      return;
    }
    if (e.key === 'Escape' && app.activeModal) {
      app.activeModal = null;
      renderModalHost();
    }
  });

  window.addEventListener('hashchange', () => {
    const next = parseRouteFromHash();
    if (next !== app.route) {
      app.route = next;
      renderApp();
    }
  });

  window.addEventListener('online', () => {
    updateTopbar();
    showToast('Back online');
  });
  window.addEventListener('offline', () => {
    updateTopbar();
    showToast('Offline mode — all cached pages & progress remain available');
  });

  // PWA install prompt interception
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    app.pwaState.deferredPrompt = e;
    app.pwaState.canInstall = true;
    updateTopbar();
    if (app.route === 'settings') renderApp();
  });

  window.addEventListener('appinstalled', () => {
    app.pwaState.deferredPrompt = null;
    app.pwaState.canInstall = false;
    showToast('Installed GATE 2027 Prep Hub!');
    updateTopbar();
  });
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    app.pwaState.swStatus = 'Not supported in this browser';
    return;
  }
  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    app.pwaState.swStatus = reg.active ? 'Active & offline-ready' : 'Installing cache…';
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          showToast('New version cached — reload anytime to update');
        } else if (worker.state === 'activated') {
          app.pwaState.swStatus = 'Active & offline-ready';
        }
      });
    });
  } catch (err) {
    app.pwaState.swStatus = `Unavailable (${err.message})`;
  }
}

async function init() {
  applyTheme();
  app.route = parseRouteFromHash();
  try {
    const [meta, gaData, careerData, csBase] = await Promise.all([
      loadMeta(),
      loadGaCommon(),
      loadCareerExams(),
      loadPaperData('CS', {}),
    ]);
    app.meta = meta;
    app.gaData = gaData;
    app.careerData = careerData;
    app.csAudit = csBase.verificationAudit;
    await loadSelectedPapers();

    setupEvents();
    renderApp();

    if (app.countdownTimer) clearInterval(app.countdownTimer);
    app.countdownTimer = setInterval(updateCountdownDom, 1000);

    registerServiceWorker();
  } catch (err) {
    const main = document.getElementById('main-content');
    if (main) {
      main.innerHTML = `
        <div class="alert alert-danger">
          ${icon('alert')}
          <div>
            <strong>Failed to load GATE 2027 Prep Hub data.</strong>
            <p class="text-sm mt-1 mb-0">ES Modules and JSON fetches require serving over HTTP(S) (e.g., <code>python3 -m http.server</code>, GitHub Pages, Netlify, or Vercel) rather than opening <code>file://</code> directly. Error: ${esc(err.message)}</p>
          </div>
        </div>
      `;
    }
  }
}

init();
