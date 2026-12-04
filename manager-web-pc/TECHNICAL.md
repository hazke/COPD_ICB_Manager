# Respiratory Health — ICB Manager Dashboard

Technical documentation for the PC manager prototype (`manager-web-pc`).

Paths below are relative to this folder unless noted.

## 1. Purpose

A browser-based prototype for ICB / NHS managers to explore COPD (and related asthma / admissions) indicators across:

- England → NHS region → ICB → GP practice

It supports briefing text, CSV download, funnel-based “look closer” flags, and colour-vision / text-size accessibility modes.

Open `index.html` in a modern browser. No build step and no backend. A network connection is only needed to load the Atkinson Hyperlegible font.

**Where to find the code**

| What | File / location |
|---|---|
| App shell, title, tabs | `index.html` (header `.top`, `<main id="main">`) |
| Boot / entry point | `js/main.js` — `DOMContentLoaded` → `ManagerApp.controller.init()` |
| Product copy / purpose text on page | `index.html` brand `<small>`; tab labels in `<nav class="tabs">` |

## 2. Stack and dependencies

| Layer | Choice |
|---|---|
| Language | Vanilla HTML, CSS, JavaScript (ES5-style IIFEs) |
| Build / package manager | None |
| Chart libraries | **None** |
| Map libraries | **None** |
| External asset | Google Fonts — Atkinson Hyperlegible |

Visualisations are custom:

- **Maps:** inline SVG (`<path>` boundaries, `<circle>` GP markers)
- **Scatter / funnel:** HTML5 Canvas (`getContext("2d")`)
- **Tables / KPI tiles / bars:** HTML + CSS

**Where to find the code**

| What | File / location |
|---|---|
| Font link only external dependency | `index.html` lines with `fonts.googleapis.com` |
| Script tags (no CDN chart/map libs) | `index.html` bottom `<script src="js/...">` block |
| SVG map drawing | `js/views/area-view.js` → `drawMap()`; `js/views/admissions-view.js` → `drawAdmissionsMap()` |
| Canvas scatter / funnel | `js/views/explore-view.js` → `drawScatter()` (`canvas#sc`, `getContext("2d")`) |
| Colour tokens / palettes | `css/tokens.css` (`:root`, `[data-colors="..."]`) |
| Component styling | `css/components.css` |

## 3. Folder structure

```text
manager-web-pc/
├── index.html
├── TECHNICAL.md
├── css/
│   ├── tokens.css      # design tokens, colour-vision palettes, text size
│   ├── base.css        # element defaults
│   └── components.css  # panels, maps, tables, explorer, dialogs
└── js/
    ├── main.js
    ├── data/
    │   ├── manager-dataset.js   # embedded real dataset + map paths
    │   └── measure-config.js    # measure metadata and Z_LIMIT
    ├── utils/
    │   └── helpers.js
    ├── model/
    │   └── manager-store.js     # state, rates, flags, pub/sub
    ├── views/
    │   ├── area-view.js
    │   ├── explore-view.js
    │   ├── admissions-view.js
    │   └── definitions-view.js
    └── controllers/
        └── app-controller.js
```

Script load order (also noted in `index.html`):

`Data → Utils → Model → Views → Controller → Main`

**Where to find the code**

| What | File / location |
|---|---|
| Explicit load-order comment | `index.html` comment above the `<script>` tags |
| Actual include order | `index.html` scripts from `manager-dataset.js` through `main.js` |

## 4. Architecture and design patterns

### 4.1 MVC

| Layer | Files | Responsibility |
|---|---|---|
| Model | `js/model/manager-store.js`, `js/data/manager-dataset.js`, `js/data/measure-config.js` | Data, derived rates, England benchmarks, UI state |
| View | `js/views/*.js` | Render HTML / SVG / Canvas from state |
| Controller | `js/controllers/app-controller.js` | Bind clicks, tabs, CSV export; subscribe to store |

`js/main.js` only boots the controller on `DOMContentLoaded`.

**Where to find the code**

| Layer | Exact symbols |
|---|---|
| Model API | `js/model/manager-store.js` → `app.store = { ... }` |
| Dataset | `js/data/manager-dataset.js` → `window.ManagerApp.DATASET = {...}` |
| Config | `js/data/measure-config.js` → `app.config = { Z_LIMIT, MEASURES, MISSING, ADMISSIONS }` |
| Views registry | each view file sets `app.views.renderArea` / `renderExplore` / `renderAdmissions` / `renderDefinitions` |
| Controller | `js/controllers/app-controller.js` → `app.controller = { init }` |
| Entry | `js/main.js` |

### 4.2 Observer (pub/sub)

The store keeps a `listeners` list.

- `subscribe(fn)` registers a re-render callback
- Mutators (`setTab`, `pickArea`, `selectGp`, …) call `notify()`
- The controller re-renders the active view when notified

**Where to find the code**

| What | File / location |
|---|---|
| `listeners`, `notify()` | `js/model/manager-store.js` — `notify` and `subscribe` |
| Subscription wiring | `js/controllers/app-controller.js` → `init()` calls `st.subscribe(render)` |
| Re-render switch | `js/controllers/app-controller.js` → `render()` chooses tab view |
| Example mutator | `js/model/manager-store.js` → `setTab`, `pickArea`, `selectGp`, etc. (each ends with `notify()`) |

### 4.3 Revealing Module Pattern

Each JS file wraps logic in an IIFE and attaches a public API to a shared namespace:

```js
(function (app) {
  // private helpers…
  app.store = { subscribe, getState, setTab, /* … */ };
})(window.ManagerApp = window.ManagerApp || {});
```

**Where to find the code**

| Module | File | Exported object |
|---|---|---|
| Dataset | `js/data/manager-dataset.js` | `ManagerApp.DATASET` |
| Config | `js/data/measure-config.js` | `ManagerApp.config` |
| Utils | `js/utils/helpers.js` | `ManagerApp.utils` |
| Store | `js/model/manager-store.js` | `ManagerApp.store` |
| Views | `js/views/*.js` | `ManagerApp.views.*` |
| Controller | `js/controllers/app-controller.js` | `ManagerApp.controller` |

Open any of those files at the top `(function (app) {` and bottom `})(window.ManagerApp ...)` wrapper.

### 4.4 Separation of concerns

- HTML: shell, header tabs, settings dialog, `#main` mount point
- CSS: tokens → base → components (ITCSS-style layering)
- JS: behaviour only; measure copy and thresholds live in config

**Where to find the code**

| Concern | File / location |
|---|---|
| Shell / dialog markup | `index.html` |
| Design tokens & themes | `css/tokens.css` |
| Base element styles | `css/base.css` |
| UI components | `css/components.css` |
| Measure labels / reading notes | `js/data/measure-config.js` → `MEASURES`, `MISSING`, `ADMISSIONS` |
| Behaviour | `js/controllers/app-controller.js` + `js/views/*` |

## 5. Application features (four tabs)

Tab switching is driven by `state.tab` in the store and the header buttons in `index.html`.

**Where to find the code (shared)**

| What | File / location |
|---|---|
| Tab buttons | `index.html` → `<nav class="tabs">` (`data-tab="area|explore|adm|defs"`) |
| Tab state | `js/model/manager-store.js` → `state.tab`, `setTab()` |
| Tab click binding | `js/controllers/app-controller.js` → `bindViewEvents()` (`[data-tab]`) |
| Which view runs | `js/controllers/app-controller.js` → `render()` |

### 5.1 Area explorer (default)

- Drill-down: England → region → ICB → GP
- Breadcrumbs to move up
- Linked map and ranked list / GP table
- Metrics: COPD prevalence, Rehab referral (COPD008), Annual review (COPD010), Exceptions (PCA)
- Missing metrics shown as disabled options: Vaccination, Smoking status
- At-a-glance tiles vs England, measure definition panel, data notes
- Auto briefing paragraph and CSV download
- GP profile with practice table and “check before acting” notes

**Where to find the code**

| Feature | File / function |
|---|---|
| Main area render | `js/views/area-view.js` → `renderArea()` (`app.views.renderArea`) |
| Breadcrumbs | `js/views/area-view.js` → `crumbs()` |
| Metric picker (incl. missing) | `js/views/area-view.js` → `metricPicker()`; missing copy in `js/data/measure-config.js` → `MISSING` |
| SVG map | `js/views/area-view.js` → `drawMap()` |
| Ranked area list | `js/views/area-view.js` → `areaList()` |
| GP table | `js/views/area-view.js` → `gpTable()`, `gpRowsSorted()`, `flagBadge()` |
| KPI tiles | `js/views/area-view.js` → `tiles()` |
| Briefing text | `js/views/area-view.js` → `briefingText()` |
| GP profile table | `js/views/area-view.js` → `gpProfile()`, `profile()` |
| Drill-down state | `js/model/manager-store.js` → `pickArea()`, `goLevel()`, `selectGp()`, `children()`, `scopeRows()` |
| CSV download | `js/controllers/app-controller.js` → `exportCsv()`; helper `js/utils/helpers.js` → `downloadCsv()` |

### 5.2 GP explorer

- **Against prevalence:** Canvas scatter (X = prevalence, Y = referral or review)
- **Against practice size:** overdispersion-adjusted funnel on eligible patients
- Region legend isolate; shortlist of practices below expected range

**Where to find the code**

| Feature | File / function |
|---|---|
| Tab shell / controls | `js/views/explore-view.js` → `renderExplore()` |
| Chart drawing | `js/views/explore-view.js` → `drawScatter()` |
| Funnel limit loop | `js/views/explore-view.js` inside `drawScatter()` when `S.chart === "funnel"` (uses `p`, `tau`, `Z`) |
| How-to-read copy | `js/views/explore-view.js` → `explain()` |
| Outlier shortlist | `js/views/explore-view.js` → `outliers()` |
| Chart mode state | `js/model/manager-store.js` → `state.chart`, `setExploreChart()`, `setExploreY()`, `toggleIso()` |
| Dot hit-testing | `js/views/explore-view.js` → `scatterHit()` |

### 5.3 Admissions and asthma

- Historic CCG-area choropleth for COPD / asthma admissions and asthma prevalence
- Per-measure colour scale; median reference line (no England total in this extract)
- Optional zoom to the area selected in Area explorer

**Where to find the code**

| Feature | File / function |
|---|---|
| Tab render | `js/views/admissions-view.js` → `renderAdmissions()` |
| Map draw | `js/views/admissions-view.js` → `drawAdmissionsMap()` |
| Legend / median note | `js/views/admissions-view.js` → `admLegend()`, `admDetail()` |
| Measure definitions | `js/data/measure-config.js` → `ADMISSIONS` |
| Admissions state | `js/model/manager-store.js` → `state.adm`, `setAdm()`, `setAdmSel()`, `setAdmZoom()` |
| Median helper | `js/utils/helpers.js` → `median()` |

### 5.4 Definitions and data notes

- Measure definitions, coverage counts, flag rules, missing data, sources

**Where to find the code**

| Feature | File / function |
|---|---|
| Whole tab HTML | `js/views/definitions-view.js` → `app.views.renderDefinitions` |
| Flag formula text shown to users | same file (string containing `Expected range = England rate ± 1.96 × √...`) |
| Coverage numbers | uses `st.counts(...)` from `js/model/manager-store.js` → `counts()` |
| τ values printed in UI | `D.meta.tau` from `js/data/manager-dataset.js` |

## 6. Data model

### 6.1 Sources

- Course extract `Full_Data` / QOF 2020/21–2021/22 GP data
- Historic CCG indicators (admissions / asthma)
- ONS boundary paths (NHS regions, ICBs July 2022; CCG April 2021 for admissions map)

All data is **embedded** in `manager-dataset.js`. There is no runtime fetch.

**Where to find the code**

| What | File / location |
|---|---|
| Embedded JSON dataset | `js/data/manager-dataset.js` — `ManagerApp.DATASET` |
| Regions / ICBs path geometry | `DATASET.regions[].path`, `DATASET.icbs[]` inside that file |
| GP compact rows | `DATASET.gps` |
| Meta (totals, τ) | `DATASET.meta` (`gp_total`, `gp_mapped`, `tau`) |
| Source note in UI | `js/views/definitions-view.js` Sources section |

### 6.2 Coverage (as documented in the prototype)

| Item | Figure |
|---|---|
| GP practices | 6,470 |
| With verified coordinates | 5,685 |
| England COPD prevalence | 1.87% |
| England COPD008 | 36.9% |
| England COPD010 | 59.8% |
| England PCA | 17.3% |

**Where to find the code**

| What | File / location |
|---|---|
| `gp_total` / `gp_mapped` | `js/data/manager-dataset.js` → `DATASET.meta` |
| England rates (computed at runtime) | `js/model/manager-store.js` → `ENG` via `rate(GPS, k)` |
| Same figures restated in design note | `../管理者端网页_设计说明.txt` section 四 |

### 6.3 GP row fields used by the store

From each compact GP array in the dataset:

| Index / field | Meaning |
|---|---|
| `c8n` | COPD008 numerator (referral recorded) |
| `c8d` | COPD008 denominator **including PCA** |
| `c10n` / `c10d` | COPD010 numerator / denominator including PCA |
| `pcan` / `pcad` | PCA count / PCA denominator |
| `list` / `regn` | List size / COPD register |
| `xy` | Map coordinates (if verified) |

Rates:

\[
\text{rate} = \frac{\sum \text{numerators}}{\sum \text{denominators}} \times 100
\]

**England** (`ENG[k]`) is that pooled rate over **all** practices in the dataset for measure `k` — not a separately imported national file.

**Where to find the code**

| What | File / location |
|---|---|
| Array → object mapping (`c8n`, `c8d`, …) | `js/model/manager-store.js` top `GPS = D.gps.map(...)` |
| `sum()`, `rate()` | `js/model/manager-store.js` |
| `ENG` construction | `js/model/manager-store.js` — `Object.keys(M).forEach(... ENG[k] = rate(GPS, k))` |
| Per-practice `g.v[k]` | same file, `GPS.forEach` loop |
| Which fields are num/den for each measure | `js/data/measure-config.js` → `MEASURES.*.n` / `MEASURES.*.d` |

### 6.4 QOF column mapping (rehab example)

| Dashboard | Source column |
|---|---|
| Referral recorded | `COPD008_Numerator` |
| Eligible (dashboard den.) | `COPD008_Denominator_plus_PCA` |
| Exceptions | `COPD008_PCA` |

**Where to find the code / source**

| What | File / location |
|---|---|
| Dashboard field names / meanings | `js/data/measure-config.js` → `MEASURES.c8` (`num`, `den`) |
| Original Excel columns | `../../Assignment1_Datasets/COPD_QoF_HeadingsCleaned.xlsx` |
| Compact values after ETL | `js/data/manager-dataset.js` → each `gps` row indices 8–9 for c8n/c8d |

## 7. Statistics: flags and funnel

### 7.1 Expected range

\[
\text{England rate} \pm 1.96 \times \sqrt{\frac{p(1-p)}{n} + \tau^2}
\]

| Symbol | Meaning in this app |
|---|---|
| \(p\) | England rate as a proportion (`ENG[k] / 100`) |
| \(n\) | Practice eligible patients (measure denominator) |
| \(\tau\) | Precomputed overdispersion from all practices |
| \(1.96\) | Approx. 95% normal critical value (`Z_LIMIT`) |

Stored τ values:

| Measure | τ |
|---|---|
| Rehab referral (`c8`) | 0.1632 |
| Annual review (`c10`) | 0.1606 |
| Exceptions (`pca`) | 0.0686 |

`τ` is **not** recalculated in the browser; it is stored under `DATASET.meta.tau`.

**Where to find the code**

| What | File / location |
|---|---|
| `Z_LIMIT = 1.96` | `js/data/measure-config.js` |
| Stored `tau` | `js/data/manager-dataset.js` → `DATASET.meta.tau` |
| z-score for each GP | `js/model/manager-store.js` inside `GPS.forEach` (`g.z[k] = (n/d - p) / Math.sqrt(...)`) |
| Funnel curves drawn | `js/views/explore-view.js` → `drawScatter()` funnel branch |
| User-facing formula text | `js/views/definitions-view.js` |
| Design note | `../管理者端网页_设计说明.txt` section 三 |

### 7.2 Flag rules

- Only practices with **≥ 10** eligible patients are flagged
- Flags mean “worth a closer look”, not “poor care”
- Prevalence is **not** flagged (need / case-finding, not service quality)
- PCA uses `highOnly` (high exceptions flagged; low is not treated as a service win)
- No deprivation or age-mix adjustment (not in the data)

**Where to find the code**

| What | File / location |
|---|---|
| `svcFlag(g, k)` | `js/model/manager-store.js` |
| `d >= 10` gate before z-score | `js/model/manager-store.js` in `GPS.forEach` |
| `flag: false` on prevalence | `js/data/measure-config.js` → `MEASURES.prev.flag` |
| `highOnly: true` on PCA | `js/data/measure-config.js` → `MEASURES.pca.highOnly` |
| Badge rendering | `js/views/area-view.js` → `flagBadge()` |
| Caveat copy (“not poor care”) | `js/views/area-view.js` profile / briefing; `js/views/definitions-view.js` Flags section |

### 7.3 Why funnel only vs practice size

The control limits depend on \(n\). When X = eligible patients, each X position has a defined upper/lower limit, so a funnel can be drawn. When X = prevalence, the formula does not use prevalence, so that chart is a scatter plot only.

**Where to find the code**

| What | File / location |
|---|---|
| Chart mode toggle UI | `js/views/explore-view.js` → `renderExplore()` (`data-chart="scatter|funnel"`) |
| X uses denominator only in funnel | `js/views/explore-view.js` → `drawScatter()` (`funnel ? X(g[m.d]) : X(g.v.prev)`) |
| Funnel omitted on scatter branch | same function: funnel limit block is inside `if (funnel) { ... }` |

## 8. Accessibility and display prefs

Prefs key: `localStorage` → `respiratory-manager-prefs`

- Colour modes: Standard, Green weak, Red weak, Blue-yellow, Grayscale
- Text size: Standard / Larger
- Colour is never the only cue: labels, symbols/words on flags, and region shapes outside Standard mode

Applied via `data-colors` and `data-text` on `<html>`.

**Where to find the code**

| What | File / location |
|---|---|
| Settings dialog markup | `index.html` → `#dlg-settings` |
| Pref key / load / save / apply | `js/model/manager-store.js` → `PREF_KEY`, `loadPrefs()`, `savePrefs()`, `applyPrefs()`, `updatePref()` |
| Settings open / radio binding | `js/controllers/app-controller.js` → `init()` / settings handlers |
| Palette CSS | `css/tokens.css` → `[data-colors="green-weak"]` etc.; `[data-text="large"]` |
| Shape mode for regions | `js/utils/helpers.js` → `useShapes()`; `js/views/explore-view.js` → `shapeSvg()`, `dot()` |

## 9. Key runtime APIs

Namespace: `window.ManagerApp`

| API | Role | Where defined |
|---|---|---|
| `ManagerApp.DATASET` | Embedded geography + GP + admissions data | `js/data/manager-dataset.js` |
| `ManagerApp.config` | Measures, missing notes, admissions defs, `Z_LIMIT` | `js/data/measure-config.js` |
| `ManagerApp.utils` | DOM helpers, formatting, colour scales, CSV download | `js/utils/helpers.js` → `app.utils = {...}` |
| `ManagerApp.store` | State + derived metrics + pub/sub | `js/model/manager-store.js` → `app.store = {...}` |
| `ManagerApp.views.*` | Tab renderers | `js/views/*.js` |
| `ManagerApp.controller.init()` | Wire events and first render | `js/controllers/app-controller.js`; called from `js/main.js` |

## 10. Limitations

- Vaccination and smoking status requested in interview but not supplied
- No agreed absolute risk thresholds; no RAG traffic-light scoring
- No case-mix / deprivation adjustment
- Admissions extract has no England total; median of areas is used as reference
- Not usability-tested with live managers
- Prototype only: no auth, no server, no live NHS feed

**Where to find the code / notes**

| Limitation | File / location |
|---|---|
| Missing vaccination / smoking | `js/data/measure-config.js` → `MISSING`; shown via `metricPicker()` in `area-view.js` |
| No RAG / threshold policy | design note `../管理者端网页_设计说明.txt`; flags only via `svcFlag` |
| No case-mix adjustment | stated in `js/views/area-view.js` profile fine print; definitions Flags section |
| Admissions uses median not England | `js/views/admissions-view.js` hint text; `admLegend()` |
| Broader limitations list | `../管理者端网页_设计说明.txt` section 五 |

## 11. How to extend safely

1. Add measure metadata in `measure-config.js` before wiring UI chrome.
2. Keep rate numerators/denominators explicit; document whether PCA is included.
3. Prefer store mutators + `notify()` over view-to-view coupling.
4. Keep map drawing in views; keep boundary path data in the dataset module.
5. If replacing Canvas/SVG with a library later, isolate it behind the existing view functions so the store contract stays unchanged.

**Where to start in code**

| Extension | Touch these first |
|---|---|
| New COPD measure | `js/data/measure-config.js` → `MEASURES`; map fields in `manager-store.js` GPS mapper; UI in `area-view.js` / `explore-view.js` |
| New store field | `js/model/manager-store.js` `state` + mutator with `notify()` |
| New tab | `index.html` tab button; `render()` in `app-controller.js`; new `js/views/...` |
| Map data change | `js/data/manager-dataset.js` geometry; drawing stays in `drawMap()` / `drawAdmissionsMap()` |
| Replace Canvas | only `js/views/explore-view.js` (`drawScatter`, `scatterHit`) |

## 12. Related files outside this folder

| File | Role |
|---|---|
| `Dashboard_Design/管理者端网页_PC版.html` | Original single-file prototype (logic before split) |
| `Dashboard_Design/管理者端网页_设计说明.txt` | Design rationale (Chinese) |
| `Assignment1_Datasets/COPD_QoF_HeadingsCleaned.xlsx` | Practice-level QOF source columns |
| `Assignment1_Datasets/PHE_Fingertips_Cleaned.xlsx` | Area-level Fingertips source (ER / course data model) |

**Where to find corresponding split modules**

If you are tracing a behaviour from the old monolith, search the same function name in:

- rates / flags / state → `js/model/manager-store.js`
- area UI → `js/views/area-view.js`
- funnel / scatter → `js/views/explore-view.js`
- admissions → `js/views/admissions-view.js`
- events / CSV → `js/controllers/app-controller.js`
