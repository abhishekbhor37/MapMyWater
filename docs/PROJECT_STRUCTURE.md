# MapMyWater — Project Structure

**Workspace Root:** `E:\APP\SIH_2025`
**Git Branch:** `main` (tracking `origin/main` → `https://github.com/abhishekbhor37/MapMyWater.git`)
**Latest Commit:** `a0c431b` (`MapMyWater V4.1 Glass Edition`)
**Audit Date:** 2026-12-30

## Active Directory Layout

```text
SIH_2025/
├── .env.local                       # Local Vercel OIDC token (NOT tracked; values redacted)
├── .gitignore                       # Allowlist-based ignore rules (out of sync with tracked files)
├── .vercel/                         # Vercel CLI link metadata (not tracked)
├── .vercelignore                    # Deployment exclusions
├── api/
│   └── v1/
│       ├── goa/latest.mjs           # Vercel serverless wrapper → functions/telemetry.mjs
│       └── india/latest.mjs         # Vercel serverless handler reading national-wells.json
├── functions/
│   ├── fallback.json                # Single-station Goa fallback (Yedda_2)
│   ├── index.mjs                    # Firebase Cloud Function v2 entry (goaTelemetry)
│   ├── package.json                 # Node 22 / firebase-functions / firebase-admin manifest
│   └── telemetry.mjs                # Shared live NWDP Goa telemetry fetcher & cache
├── WebGIS_Project/                  # Active production frontend (Vercel outputDirectory)
│   ├── index.html                   # Main HTML entry, MapLibre loader, SVG district atlas, sidebar
│   ├── districts.js                 # Interactive SVG India district atlas controller
│   ├── dwlr-readings.js             # MapLibre well layer, search, detail card & API loader
│   ├── insights.js                  # Shadow DOM dashboard: Analytics, GEC-2015 DSS, Mobile & Glass v4.1
│   ├── script.js                    # Legacy pre-refactor MapLibre script (not referenced)
│   ├── style.css                    # Legacy stylesheet (not referenced)
│   └── data/
│       ├── national_web.geojson     # Simplified India boundary (1 feature, 1.1 MB)
│       ├── state_web.geojson        # Simplified state boundaries (37 features, 3.3 MB)
│       ├── district_web.geojson     # Simplified district boundaries (732 features, 12.4 MB)
│       ├── districts.json           # Pre-projected SVG district paths (732 entries, 0.84 MB)
│       ├── national-wells.json      # National CGWB snapshot (4,793 wells, 1.4 MB)
│       ├── national-well-report.json# Per-resource ingestion report (29 resources, 27 complete)
│       ├── dwlr-latest.json         # Legacy 1-station Goa snapshot (Yedda_2)
│       ├── national_boundary.geojson# Full-res source boundary (12.3 MB, excluded by .vercelignore)
│       ├── state_boundary.geojson   # Full-res source boundary (35.7 MB, excluded by .vercelignore)
│       └── district_boundary.geojson# Full-res source boundary (137.0 MB, excluded by .vercelignore)
├── build-districts.mjs              # Generates WebGIS_Project/data/districts.json from district_boundary.geojson
├── collect-india.mjs                # Fetches all CGWB 2026–2030 NWDP resources into national-wells.json
├── deploy-mapmywater.ps1            # Legacy Firebase deploy & verification script
├── firebase.json                    # Legacy Firebase Hosting & Functions config (map-my-water-b22b6)
├── preview.mjs                      # Local HTTP dev/preview server (127.0.0.1:8181)
├── vercel.json                      # Vercel config (outputDirectory: WebGIS_Project, 2 functions)
├── national-wells.json              # Root duplicate of WebGIS_Project/data/national-wells.json
├── national-well-report.json        # Root duplicate of WebGIS_Project/data/national-well-report.json
├── install-dss-v2.cjs               # Historical patch script for DSS v2
├── install-mobile.cjs               # Historical patch script for Mobile v3
├── install-v4.cjs                   # Historical patch script for UI v4
├── install-glass.cjs                # Patch/check script for Glass v4.1 (`--check` passes)
├── MapMyWater-DSS-v2.txt            # Byte-identical copy of install-dss-v2.cjs
├── index-backup.html                # Root backup of earlier index.html
├── dwlr-readings-backup.js          # Root backup of earlier dwlr-readings.js
├── data.zip                         # Archived dataset bundle (69.3 MB)
├── MapMyWater_API_Fix.zip           # Archived patch zip
├── MapMyWater_Source.zip            # Archived source zip
├── 04_value_bin/                    # Old prototypes, .docx notes & 3× duplicated GeoJSONs (630.6 MB)
├── 05_API/                          # Earlier DWLR ingestion API (`dwlr.mjs`), Python scrapers & sample CSVs
├── 1_ADMIN/                         # Empty folder
├── 2_RAW/                           # Raw WFS shapefile archive & Esri sample text (71.6 MB)
├── 3_web_gis_skeleton/              # Source NWIC shapefiles & converted GeoJSONs (326.1 MB)
├── data/                            # Root duplicate of full-res *_boundary.geojson (176.4 MB)
├── Backup_20261218_172544/          # Local backup snapshot (2 files)
└── mw-before-tabs-*/                # 4 automated pre-patch snapshots (11 files total)
```

## Disk Usage Summary

| Folder | Size | Status |
|---|---:|---|
| `04_value_bin/` | 630.6 MB | Archive / duplicated GeoJSONs |
| `3_web_gis_skeleton/` | 326.1 MB | Raw source shapefiles & GeoJSONs |
| `WebGIS_Project/` | 194.6 MB | Active frontend (176 MB is full-res source GeoJSONs) |
| `data/` | 176.4 MB | Duplicate full-res GeoJSONs |
| `2_RAW/` | 71.6 MB | Raw zip archives |
| `.git/` | 6.8 MB | Repository history (19 tracked files) |
| Other folders | ~0.3 MB | Active code, APIs & small snapshots |

Total active tree (excluding `node_modules`, `.git`, `.vercel`, backups): **151 files**.  
Total Git-tracked files: **19 files**.
