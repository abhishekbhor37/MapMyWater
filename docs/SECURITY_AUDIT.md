# MapMyWater — Security Audit

**Audit Date:** 2026-12-30

## Summary Table

| Check | Status | Details |
|---|---|---|
| Hardcoded API keys / tokens in tracked files | **PASS** | Automated regex scan (`AIza*`, `sk-*`, `ghp_*`, `AKIA*`, `PRIVATE KEY`) returned 0 hits across active source files. Enforced in `tests/validate.mjs`. |
| Environment secrets handling | **PASS** | `.env.local` contains only `VERCEL_OIDC_TOKEN`, excluded by `.gitignore`. Value never logged or committed. |
| DOM XSS in MapLibre boundary popups | **FIXED (`KI-05`)** | Replaced `.setHTML('<h3>' + name + '</h3>...')` in [index.html](file:///E:/APP/SIH_2025/WebGIS_Project/index.html) with `document.createElement` + `textContent` + `.setDOMContent()`. |
| CSV formula injection on export | **PASS** | `insights.js` `download` handler prefixes leading `=`, `+`, `@`, `-` in text cells with `'`. |
| CORS & HTTP method validation | **FIXED (`KI-16`)** | Both `/api/v1/india/latest` and `/api/v1/goa/latest` restrict methods to `GET`/`OPTIONS`, return `405` otherwise, and set `Access-Control-Allow-Origin: *` for read-only public data. |
| TLS verification in active runtime | **PASS** | All Node.js fetches (`telemetry.mjs`, `collect-india.mjs`, `api/v1/india/latest.mjs`) use strict default HTTPS validation. |
| TLS bypass in legacy Python scrapers | **OPEN (LOW, `KI-13`)** | Unused `05_API/fetch_dwlr.py` and `fetch_all_dwlr.py` contain `verify=False` / `_create_unverified_context`. Not executed or deployed; excluded by `.gitignore` and `.vercelignore`. Recommend removing or patching if ever revived. |
| Firebase security rules | **N/A** | Active deployment uses Vercel + public read-only NWDP snapshots; no Firestore client reads/writes exist in `WebGIS_Project/`. |
| Third-party CDN supply chain | **INFO** | MapLibre GL JS 4.7.1, Font Awesome 6.4.0, and Google Fonts load via HTTPS CDNs without SRI hashes; fallback CDN (`unpkg`) exists for MapLibre. |
| Snapshot integrity / poisoning guard | **FIXED** | `collect-india.mjs` validates coordinates, timestamps (rejects future dates >5 min), numeric levels, and refuses to overwrite healthy snapshots if station count drops >50%. |
