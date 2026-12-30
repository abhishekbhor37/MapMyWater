# MapMyWater — API Documentation

All endpoints are read-only `GET` JSON APIs supporting `OPTIONS` preflight with `Access-Control-Allow-Origin: *`.

## 1. `GET /api/v1/india/latest`

Implemented in [api/v1/india/latest.mjs](file:///E:/APP/SIH_2025/api/v1/india/latest.mjs) (also mounted locally by [preview.mjs](file:///E:/APP/SIH_2025/preview.mjs)).

**Query parameters** (all optional):
- `state` — case-insensitive state/UT name (e.g., `?state=Goa`)
- `district` — case-insensitive district name
- `block` — case-insensitive block name (where populated)
- `status` — filter by `recent`, `delayed`, or `stale`
- `live=1` — when paired with `state=`, attempts an on-demand NWDP query for today/yesterday IST (cached 15 min in memory) and merges fresher readings over the snapshot

**Response (`200 OK`)**:
```json
{
  "source": "National Water Data Portal (CGWB Telemetry)",
  "importedAt": "2026-12-30T16:14:36.375Z",
  "complete": false,
  "stale": false,
  "liveMerged": false,
  "count": 38,
  "summary": { "recent": 0, "delayed": 37, "stale": 1, "outliers": 0 },
  "stations": [
    {
      "id": "...",
      "name": "Yedda_2",
      "state": "Goa",
      "district": "SOUTH GOA",
      "agency": "CGWB",
      "latitude": 14.9983,
      "longitude": 74.195,
      "quality": "ok",
      "latest": { "observedAt": "2026-12-28T18:30:00.000Z", "levelMeters": -7.485 },
      "ageHours": 21.7,
      "status": "Delayed"
    }
  ]
}
```

**Error responses:** `405` (non-GET/OPTIONS), `503` (snapshot missing/unreadable).

---

## 2. `GET /api/v1/goa/latest`

Implemented in [functions/telemetry.mjs](file:///E:/APP/SIH_2025/functions/telemetry.mjs), exposed via Vercel ([api/v1/goa/latest.mjs](file:///E:/APP/SIH_2025/api/v1/goa/latest.mjs)) and legacy Firebase ([functions/index.mjs](file:///E:/APP/SIH_2025/functions/index.mjs)).

**Behavior:**
- Queries NWDP CKAN `datastore_search` across the last **5 IST calendar days** in parallel (`q=DD-MM-YYYY`, strictly verified with `startsWith(dayStr)` to reject false matches such as Goa's LGD code `30`).
- Merges fresher rows onto the seeded fallback snapshot (`functions/fallback.json`, 38 stations) so stations temporarily offline remain visible with their original timestamps.
- Caches successful responses for **15 minutes** (`ERROR_RETRY_MS = 60 s`).
- Returns `stale: true` with `Cache-Control: no-store` if live refresh failed, or `stale: false` with `public, max-age=60, s-maxage=600` when live.

**Response (`200 OK`)** includes `importedAt`, `source`, `lookbackDays`, `partial`, `count`, `stale`, and `stations[]`.

---

## 3. Daily Refresh Automation

Workflow: [.github/workflows/refresh-dwlr.yml](file:///E:/APP/SIH_2025/.github/workflows/refresh-dwlr.yml)
- Schedule: daily at `02:30 UTC` (**08:00 AM IST**) + manual `workflow_dispatch` (`fast` or `full`).
- Runs `node collect-india.mjs --mode=fast --days=5 --concurrency=3` (~30–60 s) followed by `node tests/validate.mjs`.
- Integrity safeguard in `collect-india.mjs` refuses to overwrite snapshots if station count drops below 50% of previous (or `< 100`).
- Writes atomically (`tmp` + `rename`) and commits only when observations actually change, triggering Vercel auto-deployment.
