# MapMyWater — Known Issues & Resolution Status

Updated 2026-12-30 after Phase 3–9 fixes and browser QA.

## Resolved Issues

| ID | Area | Summary | Resolution |
|---|---|---|---|
| **KI-01** | Data Freshness | Static `2026-12-18` snapshot with all 4,793 wells `>48 h` stale | Restored live NWDP refresh (`4,250` updates pulled), added `collect-india.mjs --mode=fast`, optional `?live=1` state refresh in `api/v1/india/latest.mjs`, and daily GitHub Actions cron (`.github/workflows/refresh-dwlr.yml` at 08:00 AM IST). |
| **KI-02** | Basemap | Dead Stamen Toner URL (and subsequent CARTO Positron watermark caught in browser QA) | Replaced with free, zero-key **Esri World Light Gray Canvas** (`200 image/jpeg`, verified visually in browser). |
| **KI-03** | Local Dev Server | `preview.mjs` returned `404` for `/api/v1/india/latest` and lacked `.css` MIME | Mounted `api/v1/india/latest.mjs`, added `.css`/`.svg`/`.png`/`.ico` MIME types and safe `500` handling. |
| **KI-04** | Git Hygiene | `.gitignore` allowlist omitted tracked files | Updated allowlist to include `insights.js`, `national-wells.json`, `national-well-report.json`, `api/v1/india/latest.mjs`, `collect-india.mjs`, `package.json`, `tests/`, `docs/`, and `.github/workflows/refresh-dwlr.yml`. |
| **KI-05** | Security (XSS) | GeoJSON `State`/`District` popup used unescaped `.setHTML()` | Replaced with `document.createElement` + `textContent` + `.setDOMContent()`. |
| **KI-06** | Goa Live API | `/api/v1/goa/latest` returned only `3` stations live (`limit=2000` bug) and `1` fallback | Rewrote `functions/telemetry.mjs` to query last 5 IST dates in parallel with exact prefix verification and synced **38 Goa stations** into `fallback.json` & `dwlr-latest.json`. |
| **KI-07** | Outlier Screening | Extreme readings (`+923`/`+949 m`) shown unflagged | Added non-destructive `quality: "outlier_extreme"` flag (`>200 m`), red map ring, `⚠` in Analytics table, `Flagged (>200 m)` KPI card, and CSV `quality` column (raw values preserved). |
| **KI-09** | WebGIS Perf | Unclustered 4,793-point layer + `idle` `moveLayer` thrashing | Enabled MapLibre clustering (`clusterMaxZoom: 9`, `clusterRadius: 42`), click-to-zoom cluster expansion, and removed `idle` `moveLayer` loop. |
| **KI-10** | Network Perf | Duplicate `/api/v1/india/latest` fetch on startup | Added shared `window.__mwGetData()` loader; browser QA verified **1 single API fetch** on load. |
| **KI-14** | Tooling / QA | No root `package.json` or automated test suite | Added `package.json` and `tests/validate.mjs` (**16/16 passing**). |
| **KI-16** | CORS / Error Handling | Missing CORS headers & cold-start guard in `api/v1/india/latest.mjs` | Added `Access-Control-Allow-Origin: *`, `OPTIONS` preflight, method guard, and safe snapshot loading. |

## Remaining Open Items (External / Low Priority)

| ID | Severity | Issue | Notes |
|---|---|---|---|
| **KI-08** | Medium (Upstream) | **Bihar, Assam & Nagaland** had no recent 6-hourly rows in the 4-day NWDP window; **`Block`** field is empty (`-`) in most CGWB state feeds (`3/4,793` populated). | Upstream NWDP/CGWB data limitation; surfaced honestly in UI notice (`Partial coverage` / `block field absent in most states`). |
| **KI-11** | Low | CSS overrides remain layered across `index.html`, `dwlr-readings.js`, and `insights.js`. | Working cleanly; refactoring into standalone stylesheets can be scheduled later if desired. |
| **KI-12** | Low | ~1.2 GB of unused archive/duplicate files (`04_value_bin/`, `3_web_gis_skeleton/`, `data/`, `*.zip`, `Backup_*`, `mw-before-tabs-*`). | Not tracked by Git or deployed to Vercel; intentionally kept untouched without deletion approval. |
| **KI-13** | Low | Unused legacy Python scripts (`05_API/fetch_*.py`) disable SSL verification; `convert_shp_to_geojson.py` hardcodes `D:\SIH_2025`. | Excluded from Git and Vercel; clean up or remove only if approved. |
| **KI-15** | Info | DSS uses official CGWB GEC-2015 labels (`Safe`/`Semi-critical`/`Critical`/`Over-exploited`) and inline SVG charts instead of Plotly. | Scientifically preferred; documented in `docs/SCIENTIFIC_METHODOLOGY.md`. |
