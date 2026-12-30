# MapMyWater — Data Dictionary

## Primary Station Schema (`WebGIS_Project/data/national-wells.json`)

Top-level object:
| Field | Type | Description |
|---|---|---|
| `importedAt` | ISO-8601 UTC string | Timestamp when the dataset snapshot was generated. |
| `source` | string | Source attribution (`National Water Data Portal (CGWB Telemetry)`). |
| `complete` | boolean | `true` only if every discovered NWDP resource returned `Complete`. Currently `false` because Bihar, Assam, and Nagaland had no recent readings in the fast window. |
| `summary` | object | Aggregate counts (`uniqueWells`, `updatedWells`, `states`, `districts`, `blocksPopulated`, `outliersFlagged`, freshness buckets). |
| `stations` | array | Deduplicated CGWB station objects. |

Per-station object:
| Field | Type | Units / Format | Description |
|---|---|---|---|
| `id` | string | `base64url` JSON tuple | Deterministic key `[agency, state, district, name, lat, lon]`. |
| `name` | string | text | Station name as published by CGWB / NWDP. |
| `state` | string | text | State or Union Territory name. |
| `district` | string | text | District name. |
| `agency` | string | text | Reporting agency (`CGWB`). |
| `block` | string? | text | Block name (present only where NWDP publishes a non-`-` value; currently sparse — `3` stations). |
| `tehsil` | string? | text | Tehsil name (optional). |
| `basin` | string? | text | River basin (optional). |
| `rlMsl` | number? | metres (MSL) | Reduced level above mean sea level, when supplied by NWDP. |
| `latitude` | number | decimal degrees N | Station latitude (`6` to `38` validated). |
| `longitude` | number | decimal degrees E | Station longitude (`68` to `98` validated). |
| `quality` | string | `'ok' \| 'outlier_extreme'` | Non-destructive screening flag (`'outlier_extreme'` when `\|levelMeters\| > 200 m`). Raw reading is preserved untouched. |
| `latest.observedAt` | string | ISO-8601 UTC | Original NWDP IST acquisition timestamp converted with `+05:30` offset. |
| `latest.levelMeters` | number | metres (`m`) | Reported telemetry level preserving original NWDP sign convention (mostly negative, e.g., `-9.05 m`). **Note:** do not assume absolute depth vs. elevation without station metadata. |

API-enriched fields (`/api/v1/india/latest` & `/api/v1/goa/latest`):
| Field | Type | Description |
|---|---|---|
| `ageHours` | number \| null | Hours elapsed since `latest.observedAt`. |
| `status` | string | `'Recent'` (≤12 h), `'Delayed'` (12–48 h), `'Stale'` (>48 h), or `'Unknown'`. |

## Boundary & Auxiliary Datasets

| File | Format | Count | Key Properties |
|---|---|---:|---|
| `national_web.geojson` | GeoJSON | 1 | `REP_AREA`, `NAME`, `st_area_sh`, `st_length_` |
| `state_web.geojson` | GeoJSON | 37 | `State`, `state_code`, `st_area_sh`, `st_length_` |
| `district_web.geojson` | GeoJSON | 732 | `district_c`, `District`, `state_code`, `State`, `st_area_sh`, `st_length_` |
| `districts.json` | JSON array | 732 | `{ name, path }` pre-projected SVG paths |
| `dwlr-latest.json` | JSON | 38 | Goa station fallback snapshot synced by `collect-india.mjs` |
| `functions/fallback.json` | JSON | 38 | Server fallback for `/api/v1/goa/latest` synced by `collect-india.mjs` |
