# MapMyWater — Scientific Methodology & Data Integrity

## 1. Measurement & Sign Conventions

- **Data source:** Central Ground Water Board (CGWB) 6-hourly telemetry via the National Water Data Portal (`nwdp.nwic.gov.in`, dataset `ground-water-level-telemetry-daily-cgwb-as-assam`, 2026–2030 resources).
- **Timestamp handling:** NWDP `Data Acquisition Time` strings are IST (`+05:30`). Ingestion converts them deterministically to ISO-8601 UTC (`latest.observedAt`), and the UI renders them back in `Asia/Kolkata` (`IST`).
- **Level sign convention:** Raw values are preserved exactly as reported by NWDP (`4,442` negative, `350` positive, `1` zero across the 4,793-station snapshot). Negative numbers are **not** stripped or converted, and raw values are **not** assumed to equal `m bgl` elevation without station-level reference confirmation.
- **Data provenance labeling:** Every view distinguishes between:
  - **Live API** (`/api/v1/goa/latest` live NWDP query or `/api/v1/india/latest?state=...&live=1`)
  - **API / Daily Snapshot** (`WebGIS_Project/data/national-wells.json` refreshed daily via GitHub Actions)
  - **Cached / Fallback** (when live NWDP refresh fails)
  - **Local CSV Import** (browser-only time series or rainfall upload)
  - **Illustrative Scenario** (DSS model outputs)

## 2. Quality & Outlier Screening

- Non-destructive rule implemented in `collect-india.mjs`, `api/v1/india/latest.mjs`, `dwlr-readings.js`, and `insights.js`:
  - Records with `|levelMeters| > 200 m` receive `quality: "outlier_extreme"` (e.g., `Gopalpura_1`, Ajmer, Rajasthan at `+923.01 m`).
  - Outliers are **flagged** (red ring on map, `⚠` in Analytics table, `Flagged (>200 m)` KPI card, exported `quality` column in CSV) — **never silently deleted or altered**.
- In the local CSV historical importer, consecutive-day jumps `≥ 1 m` and multi-day gaps are surfaced as screening flags without claiming sensor failure.

## 3. Data Analytics Calculations (`insights.js` `engine()`)

- **Summary statistics (`stats()`):** Median of signed `levelMeters`, freshness counts (`≤12 h`, `12–48 h`, `>48 h`, `Unknown`), and signed histogram bins (`<−20`, `−20..−10`, `−10..−5`, `−5..0`, `0`, `>0`).
- **Daily averaging (`daily()`):** Converts ISO timestamps with timezone offset to IST calendar dates, averages observations per day, requires `≥ 2` distinct days. Anomaly plot shows `period mean − daily mean` (a level anomaly, **not** recharge volume).

## 4. Decision Support System (GEC-2015 Screening Model)

Implemented in `engine().annual(v, policy)`:
- **Rainfall infiltration recharge:**
  $$R_{\text{rif}} = A \times \max(0, P - P_{\text{th}}) \times f / 100000$$
  where $A$ is area in $\text{m}^2$ ($\text{km}^2 \times 10^6$), $P, P_{\text{th}}$ in mm, $f$ in %. Optional normalised WTF estimate is clamped to $80\%\text{–}120\%$ of $R_{\text{rif}}$ when $R_{\text{rif}} > 0$.
- **Additional recharge:** Canal seepage + pond recharge + conservation storage + surface irrigation return + stream recharge + managed aquifer recharge + harvesting + groundwater irrigation return.
- **Extractable Groundwater Resource (EGR):** $\text{Gross Recharge} \times (1 - \text{Natural Discharge \%}/100)$.
- **Stage of Extraction:** $(\text{Total Draft} / \text{EGR}) \times 100$.
- **Official CGWB GEC-2015 Categories:**
  - **Safe:** $\le 70\%$
  - **Semi-critical:** $> 70\%$ to $90\%$
  - **Critical:** $> 90\%$ to $100\%$
  - **Over-exploited:** $> 100\%$
  - **Undefined:** $\text{EGR} = 0$
- **90-day seasonal depth change:** $(\text{Seasonal Draft} - \text{Seasonal Net Recharge}) / (A \times S_y / 100)$ (positive = deeper water).

## 5. Explicit Scientific Limitations

- Starting DSS inputs are **illustrative examples**, independent of the selected map well.
- A falling groundwater-level trend alone **does not** establish an official groundwater extraction category.
- `Block` names are absent in most NWDP state feeds (`3` of `4,793` populated); Bihar and Assam currently return `0` rows from their CGWB/state 2026–2030 telemetry resources.
- Historical multi-year server-side time series are not bundled in `national-wells.json` (available only via user-supplied CSV upload).
