# MapMyWater — File Inventory

Generated directly from `E:\APP\SIH_2025` filesystem on 2026-12-30.  
Total files excluding `node_modules`, `.git`, `.vercel`, and backup folders: **151**. Git-tracked files: **19**.

## Active Source, Config & API Files

| Relative Path | Size | Tracked | Type | Purpose / Notes | Sensitive / Issues |
|---|---:|:---:|---|---|---|
| `WebGIS_Project/index.html` | 21.9 KB | Yes | HTML | Main app entry, MapLibre loader, SVG district atlas, sidebar | Dead Stamen Toner URL; unescaped GeoJSON `State`/`District` in `setHTML` popup |
| `WebGIS_Project/districts.js` | 2.3 KB | Yes | JS | Renders 732 SVG districts from `districts.json`; search & focus | Clean; works |
| `WebGIS_Project/dwlr-readings.js` | 15.9 KB | Yes | JS | MapLibre circle layer (`4,793` wells), search, detail card, API fetch | Unclustered layer; `idle` `moveLayer` thrash; duplicate API fetch with `insights.js`; CSS monkey-patches |
| `WebGIS_Project/insights.js` | 65.4 KB | Yes | JS | Shadow DOM Analytics, GEC-2015 DSS, Mobile UI, Glass v4.1 Studio | Duplicate `/api/v1/india/latest` fetch; not allowlisted in `.gitignore`; minor `innerHTML` usage |
| `api/v1/india/latest.mjs` | 1.2 KB | Yes | MJS | Vercel GET endpoint serving `national-wells.json` with `state`/`district` filters | Static snapshot only; missing from `.gitignore` allowlist; no CORS headers |
| `api/v1/goa/latest.mjs` | 70 B | Yes | MJS | Vercel GET wrapper re-exporting `functions/telemetry.mjs` | Clean |
| `functions/telemetry.mjs` | 3.4 KB | Yes | MJS | Live NWDP Goa telemetry fetcher with 15 min in-memory cache & fallback | `limit: 2000` only captures 3 of 38 Goa stations |
| `functions/fallback.json` | 371 B | Yes | JSON | Fallback payload for `/api/v1/goa/latest` | Contains only 1 station (`Yedda_2`) |
| `functions/index.mjs` | 188 B | No | MJS | Firebase Cloud Function v2 entry (`goaTelemetry`) | Legacy Firebase target |
| `functions/package.json` | 159 B | No | JSON | Node 22 Firebase Functions deps (`firebase-functions`, `firebase-admin`) | No root `package.json`; no `node_modules` installed |
| `preview.mjs` | 1.0 KB | Yes | MJS | Local Node HTTP preview server (`127.0.0.1:8181`) | Missing `/api/v1/india/latest` route; missing `.css` MIME type |
| `vercel.json` | 325 B | Yes | JSON | Vercel static output (`WebGIS_Project`) + 2 serverless function configs | Clean |
| `.vercelignore` | 363 B | Yes | Config | Excludes archives, raw shapefiles, Firebase files & full-res GeoJSONs | Clean |
| `.gitignore` | 504 B | Yes | Config | Deny-all allowlist (`/*`) + uncommitted `.vercel` / `.env*` lines | Missing `!insights.js`, `!national-wells.json`, `!national-well-report.json`, `!api/v1/india/latest.mjs` |
| `firebase.json` | 340 B | No | JSON | Legacy Firebase Hosting & Functions config | Legacy only |
| `collect-india.mjs` | 6.1 KB | No | MJS | Paginated NWDP collector producing `national-wells.json` & report | Writes to root instead of `WebGIS_Project/data/` directly |
| `build-districts.mjs` | 993 B | No | MJS | Builds `WebGIS_Project/data/districts.json` from `district_boundary.geojson` | Clean |
| `deploy-mapmywater.ps1` | 2.8 KB | No | PS1 | Firebase preview/live deploy script | Checks `districts.js` & `dwlr-readings.js`, not `insights.js` |
| `.env.local` | 1.3 KB | No | Env | Contains `VERCEL_OIDC_TOKEN` | **Sensitive** (ignored by `.gitignore`; value never inspected/printed) |

## Active Datasets (`WebGIS_Project/data/`)

| Relative Path | Size | Tracked | Purpose / Audit Notes |
|---|---:|:---:|---|
| `WebGIS_Project/data/national-wells.json` | 1.4 MB | Yes | 4,793 CGWB stations, 27 states/UTs, 443 districts, `importedAt: 2026-12-18`, no `block` field, unflagged outliers (`-194.96` to `+923.01 m`) |
| `WebGIS_Project/data/national-well-report.json` | 8.0 KB | Yes | Ingestion status for 29 NWDP resources (27 Complete; Bihar & Assam empty) |
| `WebGIS_Project/data/national_web.geojson` | 1.1 MB | Yes | 1 feature (`REP_AREA`, `NAME`, `st_area_sh`, `st_length_`) |
| `WebGIS_Project/data/state_web.geojson` | 3.3 MB | Yes | 37 features (`State`, `state_code`, ...) |
| `WebGIS_Project/data/district_web.geojson` | 12.4 MB | Yes | 732 features (`district_c`, `District`, `state_code`, `State`, ...) |
| `WebGIS_Project/data/districts.json` | 844 KB | Yes | 732 simplified SVG path entries |
| `WebGIS_Project/data/dwlr-latest.json` | 371 B | Yes | Legacy 1-station Goa snapshot (`Yedda_2`), unused by active frontend |
| `WebGIS_Project/data/national_boundary.geojson` | 12.3 MB | No | Full-resolution boundary source (excluded from Vercel) |
| `WebGIS_Project/data/state_boundary.geojson` | 35.7 MB | No | Full-resolution boundary source (excluded from Vercel) |
| `WebGIS_Project/data/district_boundary.geojson` | 137.0 MB | No | Full-resolution boundary source (used by `build-districts.mjs`) |

## Unused, Legacy, Duplicate & Archive Files (Do Not Delete Without Approval)

| Path | Size | Classification | Notes |
|---|---:|---|---|
| `WebGIS_Project/script.js` | 11.6 KB | Unused / legacy | Pre-refactor MapLibre script referencing full-res `*_boundary.geojson` & dead Stamen URL |
| `WebGIS_Project/style.css` | 5.3 KB | Unused / legacy | Not linked from `index.html`; `preview.mjs` has no `.css` MIME type |
| `national-wells.json` (root) | 1.4 MB | Exact duplicate | Byte-identical to `WebGIS_Project/data/national-wells.json` |
| `national-well-report.json` (root) | 8.0 KB | Exact duplicate | Byte-identical to `WebGIS_Project/data/national-well-report.json` |
| `install-glass.cjs` | 70.3 KB | Tooling / patch | Patch/check script (`node install-glass.cjs --check` passes) |
| `install-v4.cjs`, `install-mobile.cjs`, `install-dss-v2.cjs` | 140.8 KB | Historical patch scripts | Superseded by committed `insights.js` v4.1 |
| `MapMyWater-DSS-v2.txt` | 30.4 KB | Duplicate | Identical size to `install-dss-v2.cjs` |
| `index-backup.html`, `dwlr-readings-backup.js` | 24.4 KB | Backup | Earlier versions in root |
| `Backup_20261218_172544/`, `mw-before-tabs-*/` | ~0.3 MB | Backups (5 dirs, 13 files) | Automated pre-patch snapshots |
| `05_API/dwlr.mjs`, `dwlr-snapshot.json`, `goa-observation.csv`, `W153203073473401_dwlr_data.csv` | ~26 KB | Legacy pilot API | Earlier Goa CSV ingestion prototype; `W153203073473401` lacks real calendar dates (`Index/Date` = `1, 2, 3...`) |
| `05_API/fetch_dwlr.py`, `fetch_all_dwlr.py` | 5.0 KB | Legacy scrapers | Disable SSL verification (`verify=False`) |
| `04_value_bin/` | 630.6 MB | Archive / duplicates | 3 copies of large GeoJSONs, `.docx` notes, `convert_shp_to_geojson.py` (hardcoded `D:\SIH_2025` paths) |
| `3_web_gis_skeleton/`, `2_RAW/`, `data/`, `*.zip` | 643.4 MB | Raw/duplicate data | Shapefiles (`.shp/.dbf/.shx/.prj/.cpg/.qmd`) & zip archives |
| `1_ADMIN/` | 0 B | Empty directory | Legacy placeholder |
