(() => {
"use strict";

const SOURCE_ID = "mw-depth-3d-src";
const LAYER_ID = "mw-depth-3d";
const CAP_METERS = 100;
const HEIGHT_SCALE = 1200; // 1 m depth -> 1,200 m visual column height for national/state legibility
const COLUMN_HALF_DEG = 0.032; // ~3.5 km radius prism at Indian latitudes

let active3D = false;
let scaleFactor = 1.0;

const style = document.createElement("style");
style.textContent = `
#mw-quick-dock {
  position: fixed;
  z-index: 460;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px;
  border-radius: 24px;
  background: var(--w-card, rgba(255,255,255,0.92));
  border: 1px solid var(--w-line, rgba(16,42,67,0.14));
  box-shadow: var(--w-shadow, 0 8px 30px rgba(9,35,57,0.14));
  backdrop-filter: var(--w-blur, blur(20px));
  -webkit-backdrop-filter: var(--w-blur, blur(20px));
  font-family: Manrope, system-ui, sans-serif;
}
#mw-quick-dock button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 19px;
  background: transparent;
  color: var(--w-fg, #123548);
  font: 700 12.5px Manrope, system-ui, sans-serif;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color .18s ease, color .18s ease;
}
#mw-quick-dock button:hover {
  background: var(--w-picked, #d2ebe7);
  color: var(--w-ac, #075e62);
}
#mw-quick-dock button[aria-pressed="true"] {
  background: var(--w-primary, #103e4e);
  color: #ffffff;
}
#mw-quick-dock svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
#mw-3d-panel {
  position: fixed;
  z-index: 455;
  left: 50%;
  bottom: 76px;
  transform: translateX(-50%);
  width: min(440px, calc(100vw - 24px));
  padding: 13px 16px;
  border-radius: 18px;
  background: var(--w-card, rgba(255,255,255,0.94));
  border: 1px solid var(--w-line, rgba(16,42,67,0.14));
  color: var(--w-fg, #123548);
  box-shadow: var(--w-shadow, 0 8px 30px rgba(9,35,57,0.14));
  backdrop-filter: var(--w-blur, blur(20px));
  -webkit-backdrop-filter: var(--w-blur, blur(20px));
  font: 12px/1.45 Manrope, system-ui, sans-serif;
}
#mw-3d-panel[hidden] { display: none !important; }
#mw-3d-panel .mw3-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
#mw-3d-panel strong { font-size: 13px; letter-spacing: -.01em; }
#mw-3d-panel .mw3-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-top: 8px;
}
#mw-3d-panel .mw3-controls button {
  min-height: 30px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f1f5f9);
  color: var(--w-fg, #123548);
  font: 700 11px Manrope, system-ui, sans-serif;
  cursor: pointer;
}
#mw-3d-panel .mw3-ramp {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--w-dim, #506978);
}
#mw-3d-panel .mw3-ramp i {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 3px;
  margin-right: 3px;
}
#mw-3d-panel label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--w-dim, #506978);
}
@media (max-width: 820px), (max-height: 540px) and (pointer: coarse) {
  #mw-quick-dock {
    left: auto;
    right: max(12px, env(safe-area-inset-right));
    bottom: calc(66px + env(safe-area-inset-bottom, 0px) + 82px);
    transform: none;
    flex-direction: column;
    padding: 4px;
    border-radius: 20px;
  }
  #mw-quick-dock button {
    padding: 0 10px;
    min-height: 36px;
    font-size: 11.5px;
    width: 100%;
    justify-content: flex-start;
  }
  body.mw-typing #mw-quick-dock,
  body.mw-selected #mw-quick-dock,
  body.mw-typing #mw-3d-panel,
  body.mw-selected #mw-3d-panel {
    display: none !important;
  }
  #mw-3d-panel {
    bottom: calc(66px + env(safe-area-inset-bottom, 0px) + 12px);
    left: 12px;
    right: 12px;
    width: auto;
    transform: none;
  }
}
`;
document.head.append(style);

function ensureDock() {
  let dock = document.getElementById("mw-quick-dock");
  if (!dock) {
    dock = document.createElement("div");
    dock.id = "mw-quick-dock";
    dock.setAttribute("role", "toolbar");
    dock.setAttribute("aria-label", "MapMyWater tools");
    document.body.append(dock);
  }
  return dock;
}
window.__mwEnsureDock = ensureDock;

const dock = ensureDock();
const btn3d = document.createElement("button");
btn3d.id = "mw-btn-3d";
btn3d.type = "button";
btn3d.setAttribute("aria-pressed", "false");
btn3d.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 2L3 7v10l9 5 9-5V7l-9-5z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg><span>3D Depth</span>`;
dock.prepend(btn3d);

const panel = document.createElement("div");
panel.id = "mw-3d-panel";
panel.hidden = true;
panel.innerHTML = `
  <div class="mw3-head">
    <strong>3D Groundwater Depth Columns</strong>
    <span style="font-size:11px;color:var(--w-dim,#506978)">Click any pillar to inspect well</span>
  </div>
  <div class="mw3-ramp">
    <span><i style="background:#06b6d4"></i>&lt;5 m</span>
    <span><i style="background:#0284c7"></i>5–10 m</span>
    <span><i style="background:#f59e0b"></i>10–20 m</span>
    <span><i style="background:#ea580c"></i>20–40 m</span>
    <span><i style="background:#b91c1c"></i>&gt;40 m</span>
    <span><i style="background:#db2777"></i>Outlier</span>
  </div>
  <div class="mw3-controls">
    <button type="button" id="mw3-rotate">Rotate 45°</button>
    <button type="button" id="mw3-mh">Focus Maharashtra</button>
    <button type="button" id="mw3-reset">Reset 2D</button>
    <label>Height <input type="range" id="mw3-scale" min="0.4" max="2.5" step="0.1" value="1.0" style="width:78px"></label>
  </div>
  <div style="font-size:10px;color:var(--w-dim,#506978);margin-top:6px">
    Height ∝ |reported level| (capped at 100 m; real CGWB telemetry, no synthetic values).
  </div>
`;
document.body.append(panel);

function colorFor(absLevel, outlier) {
  if (outlier) return "#db2777";
  if (absLevel < 5) return "#06b6d4";
  if (absLevel < 10) return "#0284c7";
  if (absLevel < 20) return "#f59e0b";
  if (absLevel < 40) return "#ea580c";
  return "#b91c1c";
}

function hexagon(lon, lat, rDeg) {
  const cos = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const rx = rDeg / cos;
  const ring = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ring.push([lon + rx * Math.cos(a), lat + rDeg * Math.sin(a)]);
  }
  ring.push(ring[0]);
  return [ring];
}

function buildColumns(stations) {
  const features = [];
  for (const s of stations) {
    if (!Number.isFinite(s.latitude) || !Number.isFinite(s.longitude) || !Number.isFinite(s.latest?.levelMeters)) continue;
    const absLvl = Math.abs(s.latest.levelMeters);
    const outlier = s.quality === "outlier_extreme" || absLvl > 200;
    const visualMeters = Math.max(1.2, Math.min(absLvl, CAP_METERS));
    features.push({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: hexagon(s.longitude, s.latitude, COLUMN_HALF_DEG) },
      properties: {
        id: s.id,
        name: s.name,
        depth: absLvl,
        h: Math.round(visualMeters * HEIGHT_SCALE * scaleFactor),
        c: colorFor(absLvl, outlier),
      },
    });
  }
  return { type: "FeatureCollection", features };
}

function ensure3DLayer(map, stations) {
  const data = buildColumns(stations);
  if (map.getSource(SOURCE_ID)) {
    map.getSource(SOURCE_ID).setData(data);
  } else {
    map.addSource(SOURCE_ID, { type: "geojson", data });
  }
  if (!map.getLayer(LAYER_ID)) {
    map.addLayer({
      id: LAYER_ID,
      type: "fill-extrusion",
      source: SOURCE_ID,
      paint: {
        "fill-extrusion-color": ["get", "c"],
        "fill-extrusion-height": ["get", "h"],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0.88,
        "fill-extrusion-vertical-gradient": true,
      },
    });
  }
  map.setLayoutProperty(LAYER_ID, "visibility", active3D ? "visible" : "none");
  window.mwRaiseWellLayers?.();
}

async function set3D(enable) {
  const map = window.__mwGetMap?.();
  if (!map) return;
  const atlas = document.getElementById("atlas");
  if (enable && atlas && !atlas.hidden) {
    document.getElementById("map-mode")?.click();
  }
  active3D = enable;
  btn3d.setAttribute("aria-pressed", String(active3D));
  panel.hidden = !active3D;

  let stations = window.__mwGetStations?.() || [];
  if (!stations.length && window.__mwGetData) {
    const d = await window.__mwGetData();
    stations = d?.stations || [];
  }
  ensure3DLayer(map, stations);

  const reduced = document.documentElement.dataset.motion === "off";
  if (active3D) {
    map.easeTo({
      pitch: 56,
      bearing: -18,
      zoom: Math.max(map.getZoom(), 5.8),
      duration: reduced ? 0 : 700,
    });
  } else {
    map.easeTo({
      pitch: 0,
      bearing: 0,
      duration: reduced ? 0 : 500,
    });
  }
}

btn3d.onclick = () => set3D(!active3D);
panel.querySelector("#mw3-reset").onclick = () => set3D(false);
panel.querySelector("#mw3-rotate").onclick = () => {
  const map = window.__mwGetMap?.();
  if (!map) return;
  map.easeTo({
    bearing: (map.getBearing() + 45) % 360,
    duration: document.documentElement.dataset.motion === "off" ? 0 : 450,
  });
};
panel.querySelector("#mw3-mh").onclick = () => {
  const map = window.__mwGetMap?.();
  if (!map) return;
  map.easeTo({
    center: [76.0, 19.3],
    zoom: 6.7,
    pitch: 58,
    bearing: -20,
    duration: document.documentElement.dataset.motion === "off" ? 0 : 800,
  });
};
panel.querySelector("#mw3-scale").oninput = e => {
  scaleFactor = Number(e.target.value) || 1;
  const map = window.__mwGetMap?.();
  const stations = window.__mwGetStations?.() || [];
  if (map && active3D && stations.length) ensure3DLayer(map, stations);
};

window.__mwSet3D = set3D;
})();
