(() => {
"use strict";

const style = document.createElement("style");
style.textContent = `
#mw-drought-modal {
  position: fixed;
  inset: 0;
  z-index: 5200;
  background: var(--w-bg, #edf2f4);
  color: var(--w-fg, #123548);
  overflow: auto;
  padding: 24px 5vw 88px;
  font-family: Manrope, system-ui, sans-serif;
  box-sizing: border-box;
}
#mw-drought-modal[hidden] { display: none !important; }
#mw-drought-modal .dr-wrap { max-width: 1120px; margin: 0 auto; }
#mw-drought-modal .dr-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
#mw-drought-modal .dr-tag {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .14em;
  text-transform: uppercase;
  color: var(--w-ac, #075e62);
}
#mw-drought-modal h1 {
  margin: 4px 0 6px;
  font-size: clamp(24px, 4vw, 38px);
  letter-spacing: -.04em;
  line-height: 1.15;
}
#mw-drought-modal h2 { font-size: 16px; margin: 0 0 10px; }
#mw-drought-modal p, #mw-drought-modal small {
  color: var(--w-dim, #506978);
  font-size: 13px;
  line-height: 1.55;
  margin: 4px 0 10px;
}
#mw-drought-modal .dr-card {
  background: var(--w-card, #ffffff);
  border: 1px solid var(--w-line, #d7e5eb);
  border-radius: 20px;
  padding: 18px 20px;
  margin: 12px 0;
  box-shadow: var(--w-shadow, 0 8px 30px rgba(9,35,57,0.08));
  backdrop-filter: var(--w-blur, none);
  -webkit-backdrop-filter: var(--w-blur, none);
}
#mw-drought-modal .dr-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin: 14px 0;
}
#mw-drought-modal .dr-kpi {
  background: var(--w-card, #fff);
  border: 1px solid var(--w-line, #d7e5eb);
  border-radius: 17px;
  padding: 14px 16px;
}
#mw-drought-modal .dr-kpi small { font-size: 11px; font-weight: 700; display: block; }
#mw-drought-modal .dr-kpi strong { font-size: 24px; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
#mw-drought-modal .dr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
  gap: 14px;
}
#mw-drought-modal .dr-pill {
  display: inline-block;
  padding: 4px 11px;
  border-radius: 99px;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
}
#mw-drought-modal select, #mw-drought-modal input, #mw-drought-modal button {
  font: 600 13px Manrope, system-ui, sans-serif;
  border-radius: 11px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f1f5f9);
  color: var(--w-fg, #123548);
  padding: 8px 12px;
  min-height: 40px;
  box-sizing: border-box;
}
#mw-drought-modal button { cursor: pointer; font-weight: 700; }
#mw-drought-modal button:hover { background: var(--w-picked, #d2ebe7); color: var(--w-ac, #075e62); }
#mw-drought-modal table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
#mw-drought-modal th, #mw-drought-modal td {
  padding: 9px 6px;
  border-bottom: 1px solid var(--w-line, #e2e8f0);
  text-align: left;
}
#mw-drought-modal .dr-bar {
  display: inline-block;
  width: 72px;
  height: 8px;
  border-radius: 99px;
  background: var(--w-in, #e2e8f0);
  overflow: hidden;
  vertical-align: middle;
  margin-right: 6px;
}
#mw-drought-modal .dr-bar b { display: block; height: 100%; border-radius: 99px; }
#mw-drought-modal .dr-inputs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}
#mw-drought-modal label { display: block; font-size: 12px; font-weight: 600; color: var(--w-dim, #506978); }
#mw-drought-modal label input, #mw-drought-modal label select { width: 100%; margin-top: 4px; }
#mw-drought-modal ul { padding-left: 18px; margin: 8px 0 0; font-size: 13px; line-height: 1.65; }
#mw-drought-modal .dr-note {
  background: var(--w-in, #f0f9ff);
  border-left: 4px solid #d97706;
  padding: 11px 14px;
  border-radius: 10px;
  font-size: 12.5px;
  margin: 10px 0;
}
@media (max-width: 600px) {
  #mw-drought-modal { padding: 16px 14px 96px; }
  #mw-drought-modal .dr-card { padding: 14px; }
  #mw-drought-modal th:nth-child(4), #mw-drought-modal td:nth-child(4) { display: none; }
}
`;
document.head.append(style);

const dock = window.__mwEnsureDock ? window.__mwEnsureDock() : (() => {
  const d = document.createElement("div");
  d.id = "mw-quick-dock";
  document.body.append(d);
  return d;
})();

const btn = document.createElement("button");
btn.id = "mw-btn-drought";
btn.type = "button";
btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4m0 12v4M4.9 4.9l2.8 2.8m8.6 8.6l2.8 2.8M2 12h4m12 0h4M4.9 19.1l2.8-2.8m8.6-8.6l2.8-2.8"/><circle cx="12" cy="12" r="4"/></svg><span>Drought</span>`;
dock.append(btn);

const modal = document.createElement("section");
modal.id = "mw-drought-modal";
modal.setAttribute("role", "dialog");
modal.setAttribute("aria-modal", "true");
modal.setAttribute("aria-label", "Drought conditions and assessment");
modal.hidden = true;
modal.innerHTML = `
  <div class="dr-wrap">
    <div class="dr-top">
      <div>
        <div class="dr-tag">MapMyWater · Drought Intelligence</div>
        <h1>Groundwater Drought Monitor</h1>
        <p>Live DWLR depth-stress screening paired with Maharashtra Marathwada field context and a buffer-planning calculator.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <select id="dr-state" aria-label="Select state for drought screening"></select>
        <button type="button" id="dr-jump-3d">View in 3D</button>
        <button type="button" id="dr-close">Close</button>
      </div>
    </div>

    <div class="dr-note">
      <strong>Scientific transparency:</strong> Stress labels below are <strong>groundwater-depth screening indicators</strong> computed directly from live CGWB DWLR telemetry (excluding flagged outliers &gt;200 m). They are <strong>not</strong> official IMD meteorological or state government drought declarations.
    </div>

    <div class="dr-kpis" id="dr-kpis"></div>

    <div class="dr-grid">
      <div class="dr-card">
        <h2>Maharashtra Drought Context (Marathwada &amp; GSDA)</h2>
        <p>Marathwada remains Maharashtra's most groundwater-vulnerable belt following weak monsoon recharge, rapid reservoir depletion, and heavy reliance on borewells and emergency water tankers.</p>
        <ul>
          <li><strong>Reported monsoon stress:</strong> Regional rainfall deficits estimated around ~34%–37% with prolonged dry spells affecting Kharif crops.</li>
          <li><strong>High-risk districts (GSDA findings):</strong> Dharashiv (Osmanabad), Chhatrapati Sambhajinagar, Beed, Latur, and Parbhani show multi-metre declines relative to 5-year averages.</li>
          <li><strong>Live relief priorities:</strong> Drinking-water tanker planning, temporary well acquisition, desilting/well-deepening, and MGNREGS water-conservation works.</li>
        </ul>
        <small style="display:block;margin-top:10px">Context summarized from published GSDA / regional reports (Down To Earth, ETV Bharat, Sakal, Loksatta, EPW). Verify official taluka declarations on the Maharashtra Relief &amp; Rehabilitation portal.</small>
      </div>

      <div class="dr-card">
        <h2>Drought Readiness &amp; Buffer Calculator</h2>
        <div class="dr-inputs">
          <label>Rainfall deficit (%)<input type="number" id="dr-rain" min="0" max="100" value="35"></label>
          <label>Pumping cutback (%)<input type="number" id="dr-cut" min="0" max="80" value="15"></label>
          <label>Tanker / alt. supply (kL/day)<input type="number" id="dr-tanker" min="0" max="50000" value="120"></label>
          <label>Target households<input type="number" id="dr-hh" min="1" max="100000" value="500"></label>
          <label>Action role
            <select id="dr-role">
              <option value="admin">District Admin</option>
              <option value="farmer">Farmer</option>
              <option value="board">Water Board / Engineer</option>
            </select>
          </label>
        </div>
        <div id="dr-calc-out"></div>
      </div>
    </div>

    <div class="dr-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h2 style="margin:0" id="dr-table-title">District Groundwater Stress Ranking</h2>
        <small id="dr-table-sub">Sorted deepest median level first</small>
      </div>
      <div style="overflow:auto;margin-top:10px">
        <table>
          <thead>
            <tr><th>District</th><th>Wells</th><th>Median (m)</th><th>&gt;10 m deep</th><th>Screening</th><th>Action</th></tr>
          </thead>
          <tbody id="dr-rows"></tbody>
        </table>
      </div>
    </div>
  </div>
`;
document.body.append(modal);

const $ = id => modal.querySelector("#" + id);
let allStations = [];

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
}

function stressBand(pct10, pct20) {
  if (pct20 >= 40 || pct10 >= 75) return { label: "Severe", color: "#b91c1c" };
  if (pct20 >= 20 || pct10 >= 50) return { label: "High", color: "#d97706" };
  if (pct10 >= 25) return { label: "Moderate", color: "#0284c7" };
  return { label: "Low", color: "#0f766e" };
}

function calc() {
  const rainDef = Math.max(0, Math.min(100, Number($("dr-rain").value) || 0));
  const cut = Math.max(0, Math.min(80, Number($("dr-cut").value) || 0));
  const tankerKL = Math.max(0, Number($("dr-tanker").value) || 0);
  const hh = Math.max(1, Number($("dr-hh").value) || 1);
  const role = $("dr-role").value;

  const people = hh * 4.5; // Standard rural household assumption
  const lpcdFromTanker = (tankerKL * 1000) / people;
  const jjmGap = Math.max(0, 55 - lpcdFromTanker);
  const stress = Math.max(0, Math.min(100, Math.round(rainDef * 1.15 - cut * 0.6)));
  const band = stress >= 60 ? { l: "Critical Stress", c: "#b91c1c" }
    : stress >= 35 ? { l: "High Stress", c: "#d97706" }
    : stress >= 18 ? { l: "Watch", c: "#0284c7" }
    : { l: "Manageable", c: "#0f766e" };

  const tips = {
    admin: [
      `Target ${Math.ceil(jjmGap * people / 1000)} kL/day extra drinking-water supply to close the 55 LPCD Jal Jeevan gap (current tanker/alt: ${lpcdFromTanker.toFixed(1)} LPCD).`,
      "Prioritize drinking-water borewells and pause new deep-drilling permissions in Severe districts.",
      "Track weekly village tanker demand against real CGWB/GSDA telemetry readings.",
    ],
    farmer: [
      `Shift away from water-intensive crops toward drought-tolerant pulses/millets during a ${rainDef}% rainfall deficit.`,
      "Use drip or mulching to lock soil moisture and cut groundwater pumping.",
      "Construct farm ponds or contour trenches ahead of the next monsoon to capture runoff.",
    ],
    board: [
      "Audit high-stress districts with <5 active DWLR stations (e.g., Beed, Nanded, Thane) for denser telemetry coverage.",
      "Flag extreme readings (>200 m) for field sensor calibration before official reporting.",
      "Stage managed aquifer recharge (check dams, percolation tanks) upstream of declining aquifers.",
    ],
  };

  $("dr-calc-out").innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:12px;border-radius:12px;background:var(--w-in,#f1f5f9)">
      <div>
        <div style="font-size:11px;font-weight:700;color:var(--w-dim,#506978)">ESTIMATED DROUGHT STRESS SCORE</div>
        <strong style="font-size:22px">${stress} / 100</strong>
      </div>
      <span class="dr-pill" style="background:${band.c}">${band.l}</span>
    </div>
    <ul>${tips[role].map(t => `<li>${t}</li>`).join("")}</ul>
  `;
}

function renderState() {
  const chosen = $("dr-state").value;
  const rows = allStations.filter(s =>
    (chosen === "__ALL__" || s.state === chosen) &&
    s.quality !== "outlier_extreme" &&
    Math.abs(s.latest?.levelMeters ?? 0) <= 200
  );

  const depths = rows.map(s => Math.abs(s.latest.levelMeters));
  const med = median(rows.map(s => s.latest.levelMeters));
  const deep10 = depths.filter(v => v >= 10).length;
  const deep20 = depths.filter(v => v >= 20).length;
  const pct10 = rows.length ? (deep10 * 100) / rows.length : 0;
  const pct20 = rows.length ? (deep20 * 100) / rows.length : 0;
  const band = stressBand(pct10, pct20);

  $("dr-kpis").innerHTML = `
    <div class="dr-kpi"><small>Active wells screened</small><strong>${rows.length.toLocaleString("en-IN")}</strong></div>
    <div class="dr-kpi"><small>Median reported level</small><strong>${med !== null ? med.toFixed(2) + " m" : "—"}</strong></div>
    <div class="dr-kpi"><small>Depth ≥ 10 m</small><strong>${pct10.toFixed(1)}%</strong></div>
    <div class="dr-kpi"><small>Depth ≥ 20 m</small><strong>${pct20.toFixed(1)}%</strong></div>
    <div class="dr-kpi"><small>Screening status</small><div><span class="dr-pill" style="background:${band.color};margin-top:6px">${band.label}</span></div></div>
  `;

  const byDist = new Map();
  for (const s of rows) {
    const key = chosen === "__ALL__" ? `${s.district}, ${s.state}` : s.district;
    if (!byDist.has(key)) byDist.set(key, []);
    byDist.get(key).push(s);
  }

  const ranked = [...byDist.entries()].map(([name, list]) => {
    const dVals = list.map(x => Math.abs(x.latest.levelMeters));
    const m = median(list.map(x => x.latest.levelMeters));
    const p10 = (dVals.filter(v => v >= 10).length * 100) / list.length;
    const p20 = (dVals.filter(v => v >= 20).length * 100) / list.length;
    const deepest = list.reduce((a, b) => Math.abs(b.latest.levelMeters) > Math.abs(a.latest.levelMeters) ? b : a, list[0]);
    return { name, count: list.length, med: m, p10, p20, band: stressBand(p10, p20), deepest };
  }).sort((a, b) => a.med - b.med).slice(0, 40);

  $("dr-table-title").textContent = `${chosen === "__ALL__" ? "All India" : chosen} — District Stress Ranking`;
  const tbody = $("dr-rows");
  tbody.replaceChildren();
  for (const r of ranked) {
    const tr = document.createElement("tr");
    const c1 = document.createElement("td"); c1.textContent = r.name;
    const c2 = document.createElement("td"); c2.textContent = String(r.count);
    const c3 = document.createElement("td"); c3.textContent = `${r.med.toFixed(2)}`;
    const c4 = document.createElement("td");
    c4.innerHTML = `<span class="dr-bar"><b style="width:${r.p10.toFixed(0)}%;background:${r.band.color}"></b></span>${r.p10.toFixed(0)}%`;
    const c5 = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = "dr-pill";
    pill.style.background = r.band.color;
    pill.textContent = r.band.label;
    c5.append(pill);
    const c6 = document.createElement("td");
    const go = document.createElement("button");
    go.type = "button";
    go.textContent = "Map";
    go.style.minHeight = "30px";
    go.style.padding = "0 10px";
    go.onclick = () => {
      modal.hidden = true;
      window.dispatchEvent(new CustomEvent("mw-focus", { detail: r.deepest }));
    };
    c6.append(go);
    tr.append(c1, c2, c3, c4, c5, c6);
    tbody.append(tr);
  }
}

async function open() {
  modal.hidden = false;
  if (!allStations.length && window.__mwGetData) {
    const d = await window.__mwGetData();
    allStations = d?.stations || [];
    const sel = $("dr-state");
    sel.replaceChildren(new Option("All India", "__ALL__"));
    const states = [...new Set(allStations.map(s => s.state))].sort();
    for (const st of states) sel.add(new Option(st, st));
    sel.value = states.includes("Maharashtra") ? "Maharashtra" : "__ALL__";
  }
  renderState();
  calc();
}

btn.onclick = open;
$("dr-close").onclick = () => { modal.hidden = true; };
$("dr-state").onchange = renderState;
$("dr-jump-3d").onclick = () => {
  modal.hidden = true;
  window.__mwSet3D?.(true);
  const map = window.__mwGetMap?.();
  if ($("dr-state").value === "Maharashtra" && map) {
    map.easeTo({ center: [76.0, 19.3], zoom: 6.7, pitch: 58, bearing: -20, duration: 700 });
  }
};
for (const id of ["dr-rain", "dr-cut", "dr-tanker", "dr-hh", "dr-role"]) {
  $(id).addEventListener("input", calc);
  $(id).addEventListener("change", calc);
}
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !modal.hidden) modal.hidden = true;
});
})();
