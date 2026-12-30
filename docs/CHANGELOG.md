# MapMyWater — Changelog

All notable changes and audit milestones are recorded here.

## [4.2.2] — 2026-12-30 (AquaBot Grounded AI Assistant)

### Added
- **AquaBot AI Assistant** ([assistant.js](file:///E:/APP/SIH_2025/WebGIS_Project/assistant.js)): Grounded instant Q&A over all `4,793` CGWB wells, 27 states/UTs, 443 districts, drought screening, deepest/shallowest rankings, comparisons, outliers, freshness, and GEC-2015 methodology — with quick-prompt chips, inline map/drought/3D actions, and a one-tap `✦ Ask AI` button inside `#mw-detail`.
- **Optional Serverless Gemini Endpoint** ([api/v1/assistant.mjs](file:///E:/APP/SIH_2025/api/v1/assistant.mjs)): Uses `GEMINI_API_KEY` if set on Vercel (grounded with real CGWB JSON context); cleanly returns `{ mode: "local" }` when unconfigured so the bot works instantly with zero keys.
- Updated [preview.mjs](file:///E:/APP/SIH_2025/preview.mjs), [vercel.json](file:///E:/APP/SIH_2025/vercel.json), [.gitignore](file:///E:/APP/SIH_2025/.gitignore), and [tests/validate.mjs](file:///E:/APP/SIH_2025/tests/validate.mjs) (**23/23 passing**).

## [4.2.1] — 2026-12-30 (Well Bubble Fix, 3D Depth, Drought Monitor & Profile)

### Fixed
- **Well bubble clicks & deep-zoom disappearance:** Fixed MapLibre v4 Promise-based `getClusterExpansionZoom()` (replaced broken v3 callback), added dedicated unclustered `mw-wells-exact` source so dots stay visible and clickable from zoom 9–22+, fixed invalid nested `zoom` inside `case` expression on `circle-stroke-width` (which had dropped `mw-dots` & `mw-dots-low`), and added `glyphs` font URL (`demotiles.maplibre.org`) so cluster count numbers render cleanly (`0` console errors).

### Added
- **3D Groundwater Depth Mode** ([features-3d.js](file:///E:/APP/SIH_2025/WebGIS_Project/features-3d.js)): Interactive WebGL `fill-extrusion` hexagonal pillars scaled to real depth (`|levelMeters|`, capped at 100 m), color ramp, clickable columns, Rotate 45° / Focus Maharashtra / Height slider / Reset 2D controls.
- **Groundwater Drought Monitor** ([drought.js](file:///E:/APP/SIH_2025/WebGIS_Project/drought.js)): Defaults to **Maharashtra** (`177` active CGWB wells) with transparent DWLR depth-stress screening, Marathwada/GSDA context (clearly labeled vs. official IMD/state declarations), interactive Drought Readiness & Buffer Calculator, and ranked District Stress table with one-click `Map` jump.
- **Profile Registration & Login** ([profile.js](file:///E:/APP/SIH_2025/WebGIS_Project/profile.js)): Local browser accounts using salted **SHA-256** hashing via Web Crypto API, role & preferred state, sign in/out/delete, and well bookmarking (`☆ Save well` / `★ Saved`).
- Updated [tests/validate.mjs](file:///E:/APP/SIH_2025/tests/validate.mjs) (**20/20 passing**, including MapLibre v4 regression checks for Promise cluster click, top-level zoom expression, and `glyphs` property).

## [4.1.1] — 2026-12-30 (Live Data Restoration, Daily Automation & QA Hardening)

### Restored & Automated
- Restored live NWDP telemetry connection via upgraded [collect-india.mjs](file:///E:/APP/SIH_2025/collect-india.mjs) (`--mode=fast` / `--mode=full`, atomic writes, integrity guard, `block`/`tehsil`/`basin`/`rlMsl` capture, non-destructive `quality` outlier flag).
- Refreshed `WebGIS_Project/data/national-wells.json` (**4,793 wells**, **4,250 live observation updates** in 31 s, `2,959` fresh within 12–48 h).
- Synced **38 Goa stations** into `functions/fallback.json` and `WebGIS_Project/data/dwlr-latest.json` (previously 1 station).
- Fixed [functions/telemetry.mjs](file:///E:/APP/SIH_2025/functions/telemetry.mjs) (`/api/v1/goa/latest`) to query the last 5 IST dates in parallel with exact prefix filtering, fixing the 3-station truncation bug.
- Upgraded [api/v1/india/latest.mjs](file:///E:/APP/SIH_2025/api/v1/india/latest.mjs) with CORS, `OPTIONS` preflight, safe snapshot loading, `?block=`, `?status=`, optional `?live=1` per-state NWDP refresh, `stale` flag, and `summary` stats.
- Added [.github/workflows/refresh-dwlr.yml](file:///E:/APP/SIH_2025/.github/workflows/refresh-dwlr.yml) for automated **daily 08:00 AM IST** refresh, validation, and commit/auto-deploy.

### Fixed & Improved
- [WebGIS_Project/index.html](file:///E:/APP/SIH_2025/WebGIS_Project/index.html): Replaced dead Stamen Toner (and watermarked CARTO Positron) with free **Esri World Light Gray Canvas**; eliminated `.setHTML()` DOM XSS in boundary popups; bumped asset query strings to `v=4.1.1`.
- [WebGIS_Project/dwlr-readings.js](file:///E:/APP/SIH_2025/WebGIS_Project/dwlr-readings.js): Added MapLibre clustering (`clusterMaxZoom: 9`, `clusterRadius: 42`), removed `idle` `moveLayer` thrashing, exposed shared `window.__mwGetData()` loader, rendered `Block`/`Tehsil`/`RL (MSL)` & outlier indicator ring.
- [WebGIS_Project/insights.js](file:///E:/APP/SIH_2025/WebGIS_Project/insights.js): Reused shared loader (eliminated duplicate 1.4 MB fetch), added `Flagged (>200 m)` KPI card, `⚠` indicator & CSV `quality` column, GEC-2015 caveat, singular/plural notice grammar, and footer `Version 4.1.1`.
- [preview.mjs](file:///E:/APP/SIH_2025/preview.mjs): Mounted `/api/v1/india/latest`, added `.css`/`.svg`/`.png`/`.ico` MIME types and safe error handling.
- [.gitignore](file:///E:/APP/SIH_2025/.gitignore): Synced allowlist with all active tracked files and new tooling/docs.
- Added [package.json](file:///E:/APP/SIH_2025/package.json) and [tests/validate.mjs](file:///E:/APP/SIH_2025/tests/validate.mjs) (**16/16 passing**).

### Documentation
- Added `docs/PROJECT_STRUCTURE.md`, `docs/ARCHITECTURE.md`, `docs/FILE_INVENTORY.md`, `docs/DATA_DICTIONARY.md`, `docs/API_DOCUMENTATION.md`, `docs/SECURITY_AUDIT.md`, `docs/SCIENTIFIC_METHODOLOGY.md`, updated `docs/TESTING_REPORT.md`, `docs/KNOWN_ISSUES.md`, and `docs/CHANGELOG.md`.

## Prior Git History (Reference)
- `a0c431b` — MapMyWater V4.1 Glass Edition
- `127ecdf` — MapMyWater V4 interactive UI, glass themes and mobile redesign
- `2162b5e` — Mobile-first MapMyWater V3 with draggable well details and bottom navigation
- `fb1dab9` — Integrate groundwater DSS V2, analytics and GEC methodology
- `ed7882c` — Deploy nationwide MapMyWater interactive well explorer
