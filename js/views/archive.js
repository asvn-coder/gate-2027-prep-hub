/* Last 15 Years Papers Archive View + Local Offline PDF Reader */

import { esc } from '../utils.js';
import { icon } from '../icons.js';

export function renderArchiveView(ctx) {
  const { meta, primaryPaper, archiveLocal } = ctx;
  const isVerifiedCS = primaryPaper.code === 'CS' && primaryPaper.verified;
  const inventory = primaryPaper.archiveInventory || [];
  const pdfUrl = archiveLocal.pdfObjectUrl || '';
  const pdfName = archiveLocal.pdfName || '';
  const pdfSizeMB = archiveLocal.pdfSizeMB || '';

  return `
    <div class="stack-md view-enter">
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Last 15 Years Papers Archive (${esc(primaryPaper.code)})</h1>
          <p class="page-subtitle">
            ${isVerifiedCS
              ? 'Audited 17-PDF CS inventory (2010–2026; 20 unique sets; 1,300 unique questions) + offline local PDF reader.'
              : `${esc(primaryPaper.archiveRange || 'Up to 15 years')} — external archive links + offline local PDF reader.`
            }
          </p>
        </div>
        <div class="page-actions no-print">
          ${isVerifiedCS ? `<button type="button" class="btn" data-action="open-verification">${icon('shield')} Full Source Audit</button>` : ''}
          <a href="${esc(meta.officialPortal)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${icon('external')} Official Portal (${esc(meta.organizingInstitute)})</a>
        </div>
      </div>

      <!-- Offline Local PDF File Picker -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('filePdf')} Open Local Question Paper PDF (Offline — Zero App Bloat)</h2>
            <p class="card-desc">Pick any GATE PDF downloaded on your phone or laptop to read side-by-side offline. Files stay strictly on your device and are never uploaded or saved into localStorage.</p>
          </div>
          <div class="flex-row flex-wrap">
            <label class="btn btn-primary" for="local-pdf-picker" style="cursor:pointer;">
              ${icon('upload')} Choose PDF File
            </label>
            <input type="file" id="local-pdf-picker" accept="application/pdf,.pdf" class="sr-only" />
            ${pdfUrl ? `<button type="button" class="btn btn-sm" data-action="close-local-pdf">${icon('x')} Close PDF</button>` : ''}
          </div>
        </div>

        ${pdfUrl ? `
          <div class="stack-sm">
            <div class="flex-row justify-between flex-wrap text-xs" style="background:var(--bg-surface-alt); padding:8px 12px; border-radius:var(--radius-sm);">
              <span><strong>${esc(pdfName)}</strong> (${esc(pdfSizeMB)} MB — local session only)</span>
              <a href="${esc(pdfUrl)}" target="_blank" rel="noopener noreferrer" class="fw-600">Open in New Tab ${icon('external')}</a>
            </div>
            <iframe class="pdf-preview-frame" src="${esc(pdfUrl)}" title="Local GATE Paper PDF Viewer"></iframe>
          </div>
        ` : `
          <div style="border:1.5px dashed var(--border-strong); border-radius:var(--radius-md); padding:26px; text-align:center; background:var(--bg-surface-alt);">
            <div class="text-sm fw-600">No PDF opened yet</div>
            <p class="text-xs text-muted mt-1 mb-0">Select any official CS/branch question paper PDF from your Downloads folder to view it right here without bloating the PWA install size.</p>
          </div>
        `}
      </section>

      ${isVerifiedCS ? `
        <!-- CS Audited 17-PDF Summary Strip -->
        <section class="grid-4">
          <div class="stat-mini">
            <div class="stat-mini-label">Archival PDFs</div>
            <div class="stat-mini-val">17 <span class="text-xs text-muted">13 Text · 4 Scanned</span></div>
          </div>
          <div class="stat-mini">
            <div class="stat-mini-label">Unique Sets (Denominator)</div>
            <div class="stat-mini-val">20 <span class="text-xs text-muted">2013 dedup</span></div>
          </div>
          <div class="stat-mini">
            <div class="stat-mini-label">Total Pages / Size</div>
            <div class="stat-mini-val">680p <span class="text-xs text-muted">19.8 MB</span></div>
          </div>
          <div class="stat-mini">
            <div class="stat-mini-label">Unique Questions</div>
            <div class="stat-mini-val">1,300 <span class="text-xs text-muted">GA: 20/20</span></div>
          </div>
        </section>

        <div class="alert alert-info">
          ${icon('info')}
          <div>
            <strong>Strict Data Honesty:</strong> Missing years <strong>2015, 2017, 2021</strong> are excluded from the denominator (= 20 unique sets). <strong>2013 Booklets A–D</strong> are deduplicated as 1 set. Scanned Visual Audits: <strong>2010, 2011, 2019, 2020</strong>. Per-PDF page counts are not itemized in the audit summary, so the table honestly references the 680p / 19.8 MB total.
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>Sets Included</th>
                <th>Extraction Mode</th>
                <th>Pages</th>
                <th>Audit Notes</th>
                <th>Official / Search Link</th>
              </tr>
            </thead>
            <tbody>
              ${inventory.map((row) => {
                const isMiss = row.status === 'missing';
                const q = encodeURIComponent(`${row.linkHint} official question paper pdf`);
                return `
                  <tr style="${isMiss ? 'opacity:0.65;' : ''}">
                    <td class="mono fw-700">${row.year}</td>
                    <td>
                      ${isMiss
                        ? `<span class="badge badge-gray">Missing</span>`
                        : `<span class="badge badge-emerald">${esc(row.setLabel)}</span>`
                      }
                    </td>
                    <td>
                      ${row.mode.includes('Scanned')
                        ? `<span class="badge badge-amber">${esc(row.mode)}</span>`
                        : `<span class="text-xs fw-600">${esc(row.mode)}</span>`
                      }
                    </td>
                    <td class="text-xs text-muted">${esc(row.pages)}</td>
                    <td class="text-xs text-secondary">${esc(row.notes)}</td>
                    <td>
                      <a href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">
                        Find PDF ${icon('external')}
                      </a>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : renderNonCsArchive(primaryPaper, meta)}
    </div>
  `;
}

function renderNonCsArchive(paper, meta) {
  const isRA = Boolean(paper.newIn2027);
  const currentYear = 2026;
  const startYear = paper.code === 'DA' ? 2024 : 2012;
  const years = isRA ? [] : Array.from({ length: currentYear - startYear + 1 }, (_, i) => currentYear - i);

  return `
    <div class="stack-md">
      <div class="alert ${isRA ? 'alert-purple' : 'alert-warning'}">
        ${icon('info')}
        <div>
          ${isRA
            ? `<strong>RA — Robotics &amp; Automation is NEW in GATE 2027:</strong> No past question papers exist yet. Prepare from official syllabus topics on ${esc(meta.officialPortal)} and related EE/ME/IN/CS fundamentals.`
            : `<strong>${esc(paper.code)} Archive Slot:</strong> ${esc(paper.archiveRange || 'Up to 15 years')}. ${paper.code === 'XE' ? 'Note: TF (Textile Engg) is converted into XE9 for GATE 2027.' : ''} Use the links below to locate official papers from IIT archives, then open them locally above.`
          }
        </div>
      </div>

      ${!isRA ? `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${esc(paper.code)} Paper Archive Slots (${startYear}–${currentYear})</h2>
            <span class="badge badge-slate">External Links + Local Reader</span>
          </div>
          <div class="grid-4" style="gap:9px;">
            ${years.map((yr) => {
              const q = encodeURIComponent(`GATE ${yr} ${paper.code} official question paper pdf`);
              return `
                <a href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener noreferrer" class="stat-mini" style="display:flex; justify-content:space-between; align-items:center; text-decoration:none;">
                  <span>
                    <strong class="mono">${yr}</strong>
                    <span class="text-xs text-muted" style="display:block;">GATE ${esc(paper.code)}</span>
                  </span>
                  ${icon('external')}
                </a>
              `;
            }).join('')}
          </div>
          <p class="text-xs text-muted mt-2 mb-0">Always confirm authentic papers &amp; final answer keys directly from the organizing IIT / ${esc(meta.officialPortal)} archives.</p>
        </div>
      ` : ''}
    </div>
  `;
}
