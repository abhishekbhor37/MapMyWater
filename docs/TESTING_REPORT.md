# MapMyWater — Testing Report (Baseline + Final Verified)

**Date:** 2026-12-30  
**Environment:** Windows PowerShell 5.1 · Node `v22.19.0` · npm `10.9.3` · Built-in Browser QA  
**Status:** **ALL 16/16 automated tests PASSED** · **Glass check PASSED** · **Browser QA PASSED (0 console errors, 0 failed network requests)**

---

## 1. Automated Test Suite (`npm test` → `tests/validate.mjs`)

| Test | Result |
|---|---|
| `syntax: preview.mjs` | PASS |
| `syntax: collect-india.mjs` | PASS |
| `syntax: api/v1/goa/latest.mjs` | PASS |
| `syntax: api/v1/india/latest.mjs` | PASS |
| `syntax: functions/telemetry.mjs` | PASS |
| `syntax: WebGIS_Project/districts.js` | PASS |
| `syntax: WebGIS_Project/dwlr-readings.js` | PASS |
| `syntax: WebGIS_Project/insights.js` | PASS |
| `data: national-wells.json schema & integrity` (`4,793` unique valid stations) | PASS |
| `data: Goa fallback snapshots have >= 30 stations` (`38` in both files) | PASS |
| `data: web GeoJSONs & districts.json readable` (`1`, `37`, `732`, `732`) | PASS |
| `security: index.html has no dead Stamen/watermarked CARTO URL or unescaped setHTML popup` | PASS |
| `security: no hardcoded secrets in active source files` | PASS |
| `engine: stats(), annual() GEC-2015, daily() IST` | PASS |
| `api: /api/v1/india/latest supports CORS, state filter & summary` | PASS |
| `api: /api/v1/goa/latest returns >= 30 stations live (or fallback)` | PASS |

## 2. Glass v4.1 Compatibility Check (`npm run check:glass`)

```text
Checks passed. Station count: 4793 Median: -9.052
Map selection supported: true
```

## 3. Live NWDP Refresh Verification (`collect-india.mjs --mode=fast --days=4 --concurrency=3`)

- Completed in **31 seconds** across **29** CGWB 2026–2030 telemetry resources (**26 Complete**; Bihar, Assam & Nagaland had no recent readings in the 4-day window).
- **4,793 unique wells** preserved · **4,250 live observation updates** merged.
- **Freshness after refresh:** `2,959` wells `12–48 h` (`Delayed`), `1,834` `>48 h` (`Stale`).
- **Goa fallbacks synced:** `38` stations saved atomically into both `functions/fallback.json` and `WebGIS_Project/data/dwlr-latest.json` (previously only `1`).
- **Outlier flagged non-destructively:** `Gopalpura_1` (Ajmer, Rajasthan) at `949.23 m` (`28 Dec 2026`) marked `quality: "outlier_extreme"`.

## 4. Live Browser QA (`http://127.0.0.1:8181/`)

| Area | Viewport | Verified Behavior | Result |
|---|---|---|---|
| Load & Network | `1440×900` | `0` console errors, `0` failed requests; `/api/v1/india/latest` fetched **once** (`200 OK`) | PASS |
| WebGIS & Search | `1440×900` | Esri Satellite + clustered well circles; `4,793 wells · 27 states / UTs · 443 districts · 1 flagged`; searching `Yedda_2` opens detail card (`-7.485 m`, `29 Dec 2026, 12:00 am IST`, `RL (MSL): 114 m`, `Delayed`, `45 hours`) | PASS |
| Light Basemap | `1440×900` | Initial switch to CARTO Positron showed `API KEY REQUIRED` watermark (caught & fixed!). Replaced with **Esri World Light Gray Canvas** → clean tiles, zero watermarks, zero errors | PASS |
| Appearance Modes | `1440×900` | `Clear Glass`, `Dark`, and `Light` all switch cleanly with `aria-pressed` updates; footer reads `Version 4.1.1` | PASS |
| Data Analytics | `1440×900` | Shows `NWDP (Live API) · Partial coverage · 1 extreme value flagged (>200 m)`; `Flagged (>200 m)` KPI card visible; `Gopalpura_1` shows `949.23 ⚠` | PASS |
| Decision Support System | `1440×900` | GEC-2015 methodology note visible; Baseline `75.605%` (`Semi-critical`) & Scenario `68.209%` (`Safe`) render cleanly | PASS |
| Mobile Layout | `390×844` | Bottom nav (`Explore`, `Analytics`, `Decisions`), search bar, filter chips, and draggable `Yedda_2` bottom sheet fit cleanly with zero horizontal overflow | PASS |

## 5. Remaining Manual / Post-Deploy Checks

- Verify GitHub Actions workflow `.github/workflows/refresh-dwlr.yml` triggers cleanly after pushing to `main` (run manually once via *Actions → Refresh CGWB DWLR Readings → Run workflow*).
- After production deploy, confirm `https://sihmapmywater.vercel.app/api/v1/india/latest?state=Goa` and `/api/v1/goa/latest` both return `>= 30` stations with updated `importedAt`.
- Additional optional breakpoint screenshots (`1920×1080`, `1366×768`, `768×1024`, `360×800`) can be added during future visual regression passes.
