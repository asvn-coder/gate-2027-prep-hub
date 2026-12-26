/* Optional Career & Govt Jobs Hub View (CSE/CS-IT + UP Sample Pack + 4 Overlapping Tracks Matrix) */

import { esc } from '../utils.js';
import { icon } from '../icons.js';

export function renderCareerView(ctx) {
  const { careerData, state } = ctx;
  const prefs = state.careerPrefs || { branch: 'CS', state: 'ALL', age: '', category: 'UR', deskOnly: false, minGradPercent: 60 };
  const cats = careerData.categoryRelaxationGuide?.categories || [];
  const selectedCat = cats.find((c) => c.id === prefs.category) || { id: 'UR', label: 'General / UR', years: 0 };
  const userAge = prefs.age !== '' && !Number.isNaN(Number(prefs.age)) ? Number(prefs.age) : null;
  const userPct = Number(prefs.minGradPercent) || 0;

  const filteredExams = (careerData.exams || []).filter((ex) => {
    if (prefs.branch !== 'ALL') {
      const okBranch = ex.branches.includes('ANY') || ex.branches.includes(prefs.branch) || (prefs.branch === 'OTHER_ENG' && ex.branches.includes('ALL_CORE'));
      if (!okBranch) return false;
    }
    if (prefs.state !== 'ALL' && ex.state !== 'All India' && ex.state !== prefs.state) {
      return false;
    }
    if (prefs.deskOnly && !ex.deskFriendly) return false;
    if (ex.minGradPercent > userPct) return false;
    return true;
  });

  const groups = ['Technical Central', 'Non-Tech Central', 'State Govt (UP Sample)'];

  return `
    <div class="stack-md view-enter">
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Career &amp; Govt Jobs Hub</h1>
          <p class="page-subtitle">Parallel exams to maximize your GATE &amp; Aptitude syllabus overlap — modular JSON pack.</p>
        </div>
        <span class="badge badge-amber" style="white-space:normal; padding:6px 10px;">
          ${icon('alert')} ${esc(careerData.packLabel)}
        </span>
      </div>

      <div class="alert alert-warning">
        ${icon('info')}
        <div>${esc(careerData.disclaimer)}</div>
      </div>

      <!-- Privacy-Safe Local Eligibility Filter -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('shield')} Privacy-Safe Eligibility Filter (Stored Locally Only)</h2>
            <p class="card-desc">Optional filters run 100% in your browser — nothing leaves your device.</p>
          </div>
        </div>
        <div class="grid-3" style="gap:12px;">
          <div>
            <label class="field-label" for="car-branch">Branch / Degree</label>
            <select class="select" id="car-branch" data-career-pref="branch">
              <option value="CS" ${prefs.branch === 'CS' ? 'selected' : ''}>CS / IT (CSE)</option>
              <option value="EC" ${prefs.branch === 'EC' ? 'selected' : ''}>ECE</option>
              <option value="EE" ${prefs.branch === 'EE' ? 'selected' : ''}>Electrical (EE)</option>
              <option value="ME" ${prefs.branch === 'ME' ? 'selected' : ''}>Mechanical (ME)</option>
              <option value="CE" ${prefs.branch === 'CE' ? 'selected' : ''}>Civil (CE)</option>
              <option value="DA" ${prefs.branch === 'DA' ? 'selected' : ''}>Data Sci &amp; AI (DA)</option>
              <option value="OTHER_ENG" ${prefs.branch === 'OTHER_ENG' ? 'selected' : ''}>Other Engineering</option>
              <option value="ALL" ${prefs.branch === 'ALL' ? 'selected' : ''}>Any Graduate / Show All</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="car-state">State Filter</label>
            <select class="select" id="car-state" data-career-pref="state">
              <option value="ALL" ${prefs.state === 'ALL' ? 'selected' : ''}>All India + Sample State (UP)</option>
              <option value="All India" ${prefs.state === 'All India' ? 'selected' : ''}>Central / All India Only</option>
              <option value="Uttar Pradesh" ${prefs.state === 'Uttar Pradesh' ? 'selected' : ''}>Uttar Pradesh (Sample Pack)</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="car-min-pct">Your Graduation %: <strong class="mono">${userPct}%</strong></label>
            <input type="range" class="range-input" id="car-min-pct" min="45" max="90" step="1" value="${userPct}" data-career-pref="minGradPercent" />
            <div class="flex-row justify-between text-xs text-muted"><span>45%</span><span>60%</span><span>65%</span><span>90%</span></div>
          </div>
        </div>

        <div class="grid-3 mt-3" style="gap:12px; align-items:end;">
          <div>
            <label class="field-label" for="car-age">Optional Age (Years)</label>
            <input type="number" min="17" max="60" class="input" id="car-age" placeholder="e.g., 23" value="${esc(prefs.age)}" data-career-pref="age" />
          </div>
          <div>
            <label class="field-label" for="car-cat">Optional Category Relaxation</label>
            <select class="select" id="car-cat" data-career-pref="category">
              ${cats.map((c) => `
                <option value="${esc(c.id)}" ${prefs.category === c.id ? 'selected' : ''}>
                  ${esc(c.label)} (+${c.years} yrs approx.)
                </option>
              `).join('')}
            </select>
          </div>
          <label class="flex-row text-sm fw-600" style="padding:8px 10px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm); background:var(--bg-surface-alt); cursor:pointer;">
            <input type="checkbox" id="car-desk-only" ${prefs.deskOnly ? 'checked' : ''} data-career-pref="deskOnly" style="accent-color:var(--accent); width:16px; height:16px;" />
            Desk Posts / No Physical-Height Test Only
          </label>
        </div>
        <div class="text-xs text-muted mt-2">
          Showing <strong>${filteredExams.length}</strong> of ${(careerData.exams || []).length} exams matching your filters. ${esc(careerData.categoryRelaxationGuide?.note || '')}
        </div>
      </section>

      <!-- 4 Overlapping Preparation Tracks Matrix -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('layers')} 4 Overlapping Preparation Tracks ("Ek Baar Taiyari, Multiple Exams")</h2>
            <p class="card-desc">Bundle exams that share the same core subjects so effort compounds across cycles</p>
          </div>
        </div>
        <div class="grid-2" style="gap:12px;">
          ${(careerData.tracks || []).map((tr) => `
            <div style="border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:13px; background:var(--bg-surface-alt);">
              <div class="flex-row justify-between flex-wrap" style="gap:6px;">
                <h3 class="card-title" style="font-size:0.92rem;">${esc(tr.title)}</h3>
                <span class="badge badge-teal">${esc(tr.tagline)}</span>
              </div>
              <div class="text-xs text-secondary mt-1"><strong>Base:</strong> ${esc(tr.foundation)}</div>
              <div class="flex-row flex-wrap mt-2" style="gap:5px;">
                ${tr.exams.map((ex) => `<span class="badge badge-slate" style="font-weight:600;">${esc(ex)}</span>`).join('')}
              </div>
              <div class="text-xs text-muted mt-2"><strong>Shared topics:</strong> ${esc(tr.sharedTopics.join(' · '))}</div>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Grouped Exam Cards -->
      ${groups.map((grp) => {
        const list = filteredExams.filter((e) => e.group === grp);
        if (!list.length) return '';
        return `
          <section class="stack-sm">
            <h2 class="card-title" style="font-size:1.05rem;">${icon('briefcase')} ${esc(grp)} (${list.length})</h2>
            <div class="grid-2" style="gap:12px;">
              ${list.map((ex) => {
                const effMaxAge = ex.approxMaxAgeUR + selectedCat.years;
                let ageStatus = '';
                if (userAge !== null) {
                  ageStatus = userAge <= effMaxAge
                    ? `<span class="badge badge-emerald">✓ Age ~OK (≤ ${effMaxAge} yrs w/ ${esc(selectedCat.id)})</span>`
                    : `<span class="badge badge-crimson">Check Age (approx cap ${effMaxAge} yrs)</span>`;
                }
                return `
                  <article class="card card-compact stack-sm">
                    <div class="flex-row justify-between flex-wrap" style="align-items:flex-start; gap:8px;">
                      <div style="flex:1; min-width:0;">
                        <h3 style="margin:0; font-size:0.94rem; font-weight:700;">${esc(ex.name)}</h3>
                        <div class="text-xs text-muted mt-1">${esc(ex.frequency)} · ${esc(ex.state)}</div>
                      </div>
                      <a href="${esc(ex.officialPortal)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Portal ${icon('external')}</a>
                    </div>
                    <div class="flex-row flex-wrap" style="gap:5px;">
                      <span class="badge badge-slate">${esc(ex.track.replace('track-', 'Track '))}</span>
                      <span class="badge badge-amber">Min ~${ex.minGradPercent}%</span>
                      <span class="badge badge-teal">Approx UR Age ≤ ${ex.approxMaxAgeUR}</span>
                      ${ageStatus}
                      ${ex.deskFriendly ? `<span class="badge badge-emerald">Desk Option</span>` : ''}
                    </div>
                    <p class="text-xs text-secondary mb-0"><strong>Pattern:</strong> ${esc(ex.pattern)}</p>
                    <p class="text-xs text-muted mb-0"><strong>Eligibility Note:</strong> ${esc(ex.minPercentNote)} · ${esc(ex.physicalNote)}</p>
                    <div class="text-xs" style="color:var(--accent-text); font-weight:600;">${esc(ex.overlapNote)}</div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }).join('')}

      ${filteredExams.length === 0 ? `
        <div class="card" style="text-align:center; padding:28px;">
          <p class="fw-600 mb-0">No exams match your current branch / state / % filter.</p>
          <p class="text-xs text-muted mt-1">Try switching Branch to "Any Graduate / Show All" or lowering graduation %.</p>
        </div>
      ` : ''}
    </div>
  `;
}
