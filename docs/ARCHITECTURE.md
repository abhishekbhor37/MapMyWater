# MapMyWater — Architecture

## System Overview

MapMyWater is a zero-build static **WebGIS + Analytics + DSS** web application deployed on **Vercel** (`sihmapmywater.vercel.app`), backed by **National Water Data Portal (NWDP)** CGWB telemetry datasets and two lightweight Node.js serverless endpoints. A legacy **Firebase** configuration (`map-my-water-b22b6`) and external **Streamlit DSS** link remain in the repository for reference.

```text
NWDP CKAN API (nwdp.nwic.gov.in)
  ├── Offline script: collect-india.mjs
  │     └── generates WebGIS_Project/data/national-wells.json (4,793 CGWB wells)
  │           └── served by /api/v1/india/latest (Vercel) & static fallback
  └── Live fetch (Goa only, last 2,000 rows): functions/telemetry.mjs
        └── served by /api/v1/goa/latest (Vercel + legacy Firebase)

Browser (WebGIS_Project/index.html)
  ├── MapLibre GL JS 4.7.1 (CDN: jsDelivr → unpkg fallback)
  │     ├── Basemaps: Esri World Imagery, OSM, Stamen Toner [DEAD URL]
  │     ├── Boundaries: national_web.geojson, state_web.geojson, district_web.geojson
  │     └── Wells layer: dwlr-readings.js (unclustered circles, 4,793 points)
  ├── SVG District Atlas: districts.js + data/districts.json (732 districts)
  └── Shadow DOM Overlay: insights.js (v4.1.0)
        ├── Tab 0: Map (Explore)
        ├── Tab 1: Data Analytics (summary stats, age/level bars, CSV export, local CSV trend & rain importers)
        ├── Tab 2: Decision Support System (GEC-2015 annual budget + 90-day projection)
        ├── Mobile shell (`phone-map`, bottom nav, draggable detail sheet)
        └── Theme studio (`light`, `dark`, `glass` default + `solid` readability toggle + reduced motion)
```

## Actual Verified Technology Stack

| Layer | Active in Production | Present Only in Legacy/Archive |
|---|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JS (IIFE + Shadow DOM), MapLibre GL JS 4.7.1 (CDN), Font Awesome 6.4.0 (CDN), Google Fonts (`Manrope`, `IBM Plex Mono`) | `script.js`, `style.css` (unreferenced), Turf.js/Papa Parse (not imported anywhere in active code) |
| **Geospatial** | MapLibre GL JS, simplified GeoJSON boundaries, pre-projected SVG paths (`districts.json`) | GeoPandas conversion script (`convert_shp_to_geojson.py`), NWIC shapefiles |
| **Backend / API** | Node.js 22 ES modules via Vercel serverless functions (`api/v1/india/latest.mjs`, `api/v1/goa/latest.mjs`) | Firebase Cloud Functions v2 (`functions/index.mjs`), `05_API/dwlr.mjs` local API |
| **Analytics / DSS** | Client-side JS `engine()` (`stats`, `annual`, `daily`) + custom inline SVG charts | External Streamlit link (`R_DSS`), Python scrapers (`05_API/fetch_*.py`); no Plotly/Pandas/XGBoost code exists in this repo |
| **Hosting** | Vercel (`sihmapmywater`, team `map-my-inc`, `framework: null`, `outputDirectory: WebGIS_Project`) | Firebase Hosting (`firebase.json` → `map-my-water-b22b6`) |

## Entry Points & Module Coupling

1. **`WebGIS_Project/index.html`** — Loads Font Awesome, initializes `#map` and `#atlas`, loads `districts.js`, `dwlr-readings.js`, inline `startMap()` (loads MapLibre from CDN and GeoJSON boundaries), and `insights.js?v=4.1.0` (`defer`).
2. **`WebGIS_Project/districts.js`** — Fetches `data/districts.json` and renders 732 clickable SVG district paths. Dispatches `district-selected` custom event.
3. **`WebGIS_Project/dwlr-readings.js`** — Injects desktop theme override CSS, mounts `#mw-summary` & `#mw-detail`, exposes `window.installNationalWells(map)`, fetches `/api/v1/india/latest` (fallback `/data/national-wells.json`), refreshes every 15 min, listens for `mw-focus` / `mw-india`, emits `mw-station`.
4. **`WebGIS_Project/insights.js`** — Encapsulates three layered subsystems in a single 65 KB file:
   - `engine()`: `stats()`, `annual()` (GEC-2015), `daily()` (IST daily averaging).
   - `dashboard()`: Shadow DOM tabs, Analytics UI, CSV importers/exporters, DSS form & print report.
   - `mobile()` + `studio()`: Responsive phone layout, settings `<dialog>`, theme modes (`light`/`dark`/`glass`), Web Animations, reduced transparency/contrast support.
   - Independently re-fetches `/api/v1/india/latest` (duplicate request with `dwlr-readings.js`).

## Data & API Endpoints

| Route | Implementation | Data Source | Behavior |
|---|---|---|---|
| `GET /api/v1/india/latest` | `api/v1/india/latest.mjs` | Static `WebGIS_Project/data/national-wells.json` loaded once at cold start | Supports `?state=` and `?district=`; computes `ageHours` & `status` (`Recent` ≤12 h, `Delayed` ≤48 h, `Stale` >48 h). Does **not** refresh live. |
| `GET /api/v1/goa/latest` | `api/v1/goa/latest.mjs` → `functions/telemetry.mjs` | Live NWDP datastore (`6a4a0630-f612-4d57-b340-51c151ab7562`) with `fallback.json` | Fetches latest 2,000 rows (`_id desc`), caches 15 min (retry 60 s on error). Returns `stale` flag. Not currently consumed by `WebGIS_Project` frontend. |
| `GET /data/national-wells.json` | Static asset | Same snapshot (4,793 wells, `2026-12-18T11:35:04.678Z`) | Fallback when `/api/v1/india/latest` fails. |

## Verified Data Coverage (as of 2026-12-30)

- **Stations:** 4,793 unique CGWB station IDs across **27 states/UTs** and **443 districts** (`complete: false`).
- **Missing states from 29 discovered NWDP resources:** Bihar and Assam returned `0 usable readings`.
- **Block-level field:** **Not present** in `national-wells.json` (`HAS_BLOCK_FIELD: false`).
- **Historical time series:** **Not stored** in `national-wells.json` (latest observation only per station). Multi-day trend analysis works via client-side CSV upload (`observedAt,levelMeters`).
- **Shared coordinates:** 185 coordinate pairs host more than one station ID (handled by `#mw-nearby` selector).
- **Level distribution:** 4,442 negative, 350 positive, 1 zero (`min: -194.96 m`, `max: +923.01 m`, `median: -8.9 m`).
- **Timestamp span:** `2025-12-31T18:30:00Z` to `2026-12-17T12:33:00Z` (all 4,793 are `>48 h` old relative to `2026-12-30`; 643 are `>30 days` old).
- **Goa pilot fallback:** `functions/fallback.json` and `WebGIS_Project/data/dwlr-latest.json` contain only **1 station** (`Yedda_2`), not 32/38.
