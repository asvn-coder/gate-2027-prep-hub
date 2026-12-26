# GATE 2027 Prep Hub

A complete, responsive, zero-backend, offline-first **Progressive Web App (PWA)** designed for **all 30 official GATE 2027 test papers** (organized by IIT Madras), with **CS/IT pre-loaded as the Flagship Verified Blueprint** backed by audited 2010–2026 PYQ frequency data.

## Highlights

- **Pure Web Stack (Zero Backend, Zero Paid APIs, Zero CDN Dependencies):** Vanilla HTML, CSS, modular ES Modules, and inline SVG charts/icons so the app loads instantaneously and works 100% offline after the first visit.
- **Full PWA Support:** `manifest.json`, offline-first `sw.js` Service Worker caching all 30 branch JSON templates + assets, custom **Install App** button, and iOS Safari **Add to Home Screen** helper steps.
- **All 30 Official GATE 2027 Papers:** Includes the brand-new **RA (Robotics & Automation)** paper, **TF merged into XE9**, multi-shift papers (`CS1–CS3`, `CE1–CE2`, `DA1–DA2`, `EC1–EC2`), two-part/optional papers (`AR`, `GE`, `GG`, `RA`, `XE`, `XH`, `XL`), and **Optional 2nd Paper Auto-Deduplication** (common GA & Maths).
- **Verified CS (2010–2026) Blueprint:**
  - Complete 60 subtopics across 11 subject areas (22 L1, 21 L2, 11 L3, 6 L4 incl. 3 retired + 1 inactive*).
  - 11 Mandatory 8/8 Recent-Era Hits (2022–2026), Top 7 Rising vs 7 Cooling Active momentum diverging chart, Level Distribution donut/bar chart, and Subject Completion Heatmap.
  - CS 2027 Syllabus Revision Summary (7 unchanged + 3 rewritten: Digital Logic, COA, Computer Networks).
  - Full **Source Verification** audit modal & **17-PDF Archive Inventory Table** (680 pages, 19.8 MB, 13 Text + 4 Scanned Visual Audits [2010, 2011, 2019, 2020], 2013 deduplicated, 2015/2017/2021 missing → 20 unique sets, 1,300 unique Qs).
- **Time-Adaptive Dynamic Study Scheduler:** Auto-calibrates into **Emergency (≤21d)**, **Short-Term (22–60d)**, **Medium-Term (61–120d)**, or **Long-Term (121+d)** based on your shift date (or custom GATE 2028+ date), daily hours slider (1–12h), target mode, and current level — rebalancing live whenever you tick a topic. Includes **Print / Save Study Plan as PDF**.
- **Dedicated General Aptitude (15 Marks) + Hinglish YouTube Hub:** Tracks all 4 official GA sections + searchable 30-topic × 5-teacher free YouTube directory with one-click playlist search links & copy buttons.
- **Offline Local Question Paper PDF Reader:** Open your own downloaded PDFs directly in-browser (`URL.createObjectURL`) without bloating the app or sending files anywhere.
- **Optional Career & Govt Jobs Hub:** CSE/CS-IT + UP Sample Pack (15 exams across Technical Central, Non-Tech Central, and UP State Govt), privacy-safe local eligibility filter (branch, state, age + category relaxation, desk-post toggle, min %), and 4 Overlapping Preparation Tracks Matrix.
- **Backup & Sync (Zero Backend):** Versioned `localStorage` (`gate2027_prep_hub_v1`), **Export Progress (JSON)**, **Import Progress (JSON — Replace or Merge)**, and **Reset Progress** with confirmation modal.

## Run Locally

Because ES Modules and Service Workers require HTTP(S), serve this folder locally rather than opening `index.html` via `file://`:

```bash
# Option 1: Python 3
python3 -m http.server 8080

# Option 2: Node.js
npx serve -l 8080
```

Then open `http://localhost:8080` in Chrome, Edge, Firefox, or Safari.

## Deploy Free (GitHub Pages / Netlify / Vercel)

### GitHub Pages
1. Push this folder to a GitHub repository.
2. Open **Settings → Pages → Build and deployment → Source: Deploy from a branch** (`main` / root).
3. Access your live HTTPS PWA at `https://<username>.github.io/<repo>/`. (All asset and Service Worker paths are relative `./...`, so subpaths work out of the box!)

### Netlify / Vercel
- Drag-and-drop this folder onto **Netlify Drop**, or connect the repo to **Vercel / Netlify** with no build command and publish directory `.`.

## Plugging In Data for the Other 29 Branches

Two zero-code ways:

1. **In the App (per user, localStorage):**
   Switch to any branch (e.g., `EC`, `ME`, `DA`), click **Upload Branch PYQ JSON** inside **Syllabus** or **Settings**, and select your audited `.json` file matching the schema shown in the modal.

2. **In the Repository (for everyone):**
   Replace `/data/papers/<CODE>.json` (e.g., `data/papers/DA.json`) with your audited JSON following `data/papers/CS.json`'s structure (`verified: true`, `topics`, `subjects`, optional `levelDistribution`, `syllabusRevision2027`, and `archiveInventory`). The UI automatically activates verified probability badges, charts, and scheduler prioritization without changing a single line of JS!

## Folder Structure

```
gate-2027-prep-hub/
├── index.html
├── manifest.json
├── sw.js
├── README.md
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-512.png
│   ├── apple-touch-icon.png
│   └── favicon-32.png
├── css/
│   ├── tokens.css
│   ├── layout.css
│   └── components.css
├── js/
│   ├── app.js
│   ├── icons.js
│   ├── utils.js
│   ├── storage.js
│   ├── data-loader.js
│   ├── scheduler.js
│   ├── charts.js
│   ├── modals.js
│   └── views/
│       ├── dashboard.js
│       ├── syllabus.js
│       ├── scheduler-view.js
│       ├── ga-hub.js
│       ├── archive.js
│       ├── career.js
│       └── settings.js
└── data/
    ├── gate2027_meta.json
    ├── ga_common.json
    ├── career_exams.json
    └── papers/
        ├── CS.json  (Verified 2010–2026 Blueprint — 60 subtopics)
        └── <29 other papers>.json  (Honest syllabus templates)
```

## Important Disclaimer

Exam schedules, syllabi, results dates, and career exam eligibility norms are **tentative / approximate reference indicators**. Always confirm final official details on your admit card and on **https://gate2027.iitm.ac.in** (or the respective recruiter's latest official notification).
