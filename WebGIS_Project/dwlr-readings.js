(() => {
"use strict";

const css = document.createElement("style");

css.textContent = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

:root {
  --ink:#102a43;
  --sub:#64748b;
  --blue:#0284c7;
  --line:#e2e8f0;
  --surface:#ffffff;
  --shadow:0 8px 30px #102a431a;
}

body,button,input,select,.maplibregl-map {
  font-family:Manrope,system-ui,sans-serif!important;
}

body {
  color:var(--ink);
  background:#e7eff3;
}

#dwlr-readings,.top-controls {
  display:none!important;
}

#atlas[hidden] {
  display:none!important;
}

#atlas + div {
  left:68px!important;
  top:16px!important;
  width:260px;
  max-width:calc(100vw - 150px)!important;
  padding:15px!important;
  border:1px solid var(--line);
  border-radius:18px!important;
  box-shadow:var(--shadow)!important;
  color:var(--ink);
}

#atlas + div strong {
  font-size:21px;
  font-weight:800;
  letter-spacing:-.8px;
}

#district-search,#mw-search {
  padding:11px 13px!important;
  width:100%;
  box-sizing:border-box;
  border:1px solid var(--line);
  background:#f8fafc;
  border-radius:10px;
  color:var(--ink);
  font-size:13px;
  outline:none;
}

#district-search:focus,#mw-search:focus {
  border-color:var(--blue);
  box-shadow:0 0 0 3px #0284c716;
}

#reset-district,#map-mode,.mw-btn {
  border:1px solid var(--line);
  background:#fff;
  color:var(--ink);
  padding:8px 12px;
  margin:7px 4px 0 0;
  border-radius:9px;
  cursor:pointer;
  font-weight:700;
  font-size:12px;
}

#reset-district:hover,#map-mode:hover,.mw-btn:hover {
  background:#e0f2fe;
  color:#0369a1;
}

#district-status {
  display:block;
  color:var(--sub);
  font-size:11px;
  margin-top:6px;
}

.sidebar {
  background:#fff!important;
  border:none!important;
  box-shadow:var(--shadow)!important;
  box-sizing:border-box;
}

.sidebar:not(.open) {
  visibility:hidden;
}

.sidebar-toggle {
  border-radius:13px!important;
  background:white!important;
  color:var(--ink)!important;
  box-shadow:var(--shadow)!important;
  border:1px solid var(--line)!important;
}

.maplibregl-ctrl-group {
  border-radius:12px!important;
  overflow:hidden;
  box-shadow:var(--shadow)!important;
}

.mw-card {
  position:fixed;
  z-index:50;
  background:var(--surface);
  color:var(--ink);
  border:1px solid var(--line);
  border-radius:20px;
  box-shadow:var(--shadow);
  padding:18px;
  box-sizing:border-box;
}

#mw-summary {
  left:20px;
  bottom:48px;
  width:284px;
}

#mw-detail {
  right:60px;
  top:22px;
  width:325px;
  max-height:calc(100vh - 80px);
  overflow:auto;
}

#mw-detail[hidden] {
  display:none;
}

.mw-caption {
  color:var(--sub);
  font-size:10px;
  font-weight:800;
  letter-spacing:1.35px;
  text-transform:uppercase;
}

.mw-count {
  margin:4px 0;
  font-size:30px;
  font-weight:800;
  letter-spacing:-1.4px;
}

.mw-small {
  color:var(--sub);
  font-size:12px;
  line-height:1.6;
}

.mw-legend {
  display:flex;
  flex-wrap:wrap;
  gap:12px;
  margin-top:13px;
  font-size:11px;
  font-weight:600;
}

.mw-dot {
  display:inline-block;
  width:9px;
  height:9px;
  margin-right:4px;
  border-radius:50%;
}

#mw-name {
  margin:8px 28px 3px 0;
  font-size:22px;
  font-weight:800;
  line-height:1.25;
  overflow-wrap:anywhere;
  letter-spacing:-.65px;
}

#mw-value {
  font-family:'IBM Plex Mono',monospace;
  font-size:30px;
  font-weight:600;
  color:#0369a1;
  letter-spacing:-1px;
  margin-top:5px;
}

.mw-measurement {
  margin:16px 0;
  padding:15px;
  border-radius:13px;
  background:#f0f9ff;
}

.mw-row {
  display:flex;
  justify-content:space-between;
  gap:10px;
  padding:10px 0;
  border-bottom:1px solid #eef2f6;
  font-size:12px;
}

.mw-row span {
  color:var(--sub);
}

.mw-row strong {
  text-align:right;
  overflow-wrap:anywhere;
  max-width:65%;
}

#mw-close {
  position:absolute;
  right:14px;
  top:14px;
  border:0;
  background:#f1f5f9;
  color:var(--ink);
  width:30px;
  height:30px;
  border-radius:50%;
  cursor:pointer;
  font-size:19px;
}

#mw-nearby {
  width:100%;
  margin-top:12px;
  padding:8px;
  border:1px solid var(--line);
  border-radius:8px;
}

#mw-results {
  max-height:160px;
  overflow:auto;
}

#mw-results button {
  background:white;
  border:0;
  border-bottom:1px solid var(--line);
  color:var(--ink);
  font-size:12px;
  padding:10px 4px;
  cursor:pointer;
  width:100%;
  text-align:left;
}

#mw-results button:hover {
  background:#f0f9ff;
}

@media(max-width:700px) {
  #mw-summary {
    left:12px;
    bottom:36px;
    width:calc(100vw - 24px);
    padding:13px;
  }

  #mw-detail {
    left:10px;
    right:10px;
    bottom:24px;
    top:auto;
    width:auto;
    max-height:55vh;
  }

  body.mw-selected #mw-summary {
    display:none;
  }

  #atlas + div {
    left:54px!important;
    top:10px!important;
    max-width:calc(100vw - 132px)!important;
    padding:11px!important;
  }

  #atlas + div strong {
    font-size:18px;
  }

  .mw-count {
    font-size:24px;
  }
}
`;

document.head.append(css);

const summary = document.createElement("section");
summary.id = "mw-summary";
summary.className = "mw-card";

summary.innerHTML = `
  <div class="mw-caption">Groundwater network</div>
  <div class="mw-count" id="mw-count">Loading...</div>
  <div id="mw-coverage" class="mw-small"></div>
  <div style="margin-top:12px">
    <input id="mw-search"
      placeholder="Search well, district or state"
      aria-label="Search groundwater stations">
    <div id="mw-results"></div>
  </div>
  <div class="mw-legend">
    <span><i class="mw-dot" style="background:#16a34a"></i>Recent</span>
    <span><i class="mw-dot" style="background:#f59e0b"></i>Delayed</span>
    <span><i class="mw-dot" style="background:#94a3b8"></i>Stale</span>
  </div>
  <div class="mw-small" id="mw-generated"
    style="margin-top:10px;font-size:10px"></div>
`;

document.body.append(summary);

const detail = document.createElement("section");
detail.id = "mw-detail";
detail.className = "mw-card";
detail.hidden = true;

detail.innerHTML = `
  <button id="mw-close" aria-label="Close well details">&times;</button>
  <div class="mw-caption">Monitoring station</div>
  <h2 id="mw-name"></h2>
  <div class="mw-small" id="mw-location"></div>
  <select id="mw-nearby" aria-label="Nearby stations" hidden></select>

  <div class="mw-measurement">
    <div class="mw-caption">Groundwater level</div>
    <div id="mw-value"></div>
    <div class="mw-small" id="mw-date"></div>
  </div>

  <div id="mw-metadata"></div>

  <button class="mw-btn" id="mw-zoom">Zoom to well</button>
  <button class="mw-btn" id="mw-copy">Copy coordinates</button>

  <div class="mw-small" style="margin-top:14px">
    National Water Data Portal
  </div>
`;

document.body.append(detail);

const el = id => document.getElementById(id);

const format = new Intl.DateTimeFormat("en-IN", {
  timeZone:"Asia/Kolkata",
  dateStyle:"medium",
  timeStyle:"short"
});

let stations = [];
let selected = null;
let map = null;

const stationIndex = new Map();

function freshness(s) {
  const age = (Date.now() -
    Date.parse(s.latest.observedAt)) / 3600000;

  return age <= 12 ? "Recent" :
    age <= 48 ? "Delayed" : "Stale";
}

function row(label,value) {
  const line = document.createElement("div");
  line.className = "mw-row";

  const left = document.createElement("span");
  const right = document.createElement("strong");

  left.textContent = label;
  right.textContent = value;

  line.append(left,right);
  el("mw-metadata").append(line);
}


window.addEventListener('mw-focus',event=>{
 const s=event.detail
 if(!s||!s.latest)return
 const group=stations.filter(x=>x.latitude===s.latitude&&x.longitude===s.longitude)
 showStation(s,group.length?group:[s])
 focusWell(s)
})
window.addEventListener('mw-india',()=>map?.fitBounds([[68,6],[98,37]],{padding:{top:Math.min(122,innerHeight*.24),bottom:Math.min(76,innerHeight*.14),left:28,right:28},duration:document.documentElement.dataset.motion==='off'?0:480}))
function showStation(s, nearby = [s]) {
  if(s) window.dispatchEvent(new CustomEvent('mw-station',{detail:s}));

  if (!s) return;

  selected = s;

  detail.hidden = false;
  document.body.classList.add("mw-selected");

  el("mw-name").textContent = s.name;
  el("mw-location").textContent =
    `${s.district}, ${s.state}`;

  el("mw-value").textContent =
    `${s.latest.levelMeters} m`;

  el("mw-date").textContent =
    format.format(new Date(s.latest.observedAt)) + " IST";

  el("mw-metadata").replaceChildren();

  const isOutlier = s.quality === "outlier_extreme" || Math.abs(s.latest.levelMeters) > 200;
  row("Data status",freshness(s) + (isOutlier ? " · Flagged outlier" : ""));
  row("Agency",s.agency || "Unavailable");
  row("State",s.state);
  row("District",s.district);
  if (s.block) row("Block",s.block);
  if (s.tehsil) row("Tehsil",s.tehsil);
  if (Number.isFinite(s.rlMsl)) row("RL (MSL)",s.rlMsl + " m");
  if (isOutlier) row("Quality check","Extreme value (>200 m) — verify sensor");
  row("Latitude",s.latitude.toFixed(5) + "° N");
  row("Longitude",s.longitude.toFixed(5) + "° E");

  if (s.code) row("Station code",s.code);

  const age = Math.floor(
    (Date.now()-Date.parse(s.latest.observedAt))/3600000
  );

  row("Reading age",Math.max(0,age) + " hours");

  const chooser = el("mw-nearby");
  chooser.hidden = nearby.length < 2;

  chooser.replaceChildren();

  nearby.forEach((station,i) => {
    chooser.add(new Option(
      `${i+1}. ${station.name} (${station.district})`,
      station.id
    ));
  });

  chooser.value = s.id;

  chooser.onchange = () => {
    showStation(stationIndex.get(chooser.value),nearby);
  };

  if (map?.getLayer("mw-selected")) {
    map.setFilter("mw-selected",[
      "==",["get","id"],s.id
    ]);
  }
  window.dispatchEvent(new CustomEvent("mw-station-selected",{detail:s}));

  el("mw-copy").textContent = "Copy coordinates";
}

function closeDetails() {
  selected = null;
  detail.hidden = true;
  document.body.classList.remove("mw-selected");

  if (map?.getLayer("mw-selected")) {
    map.setFilter("mw-selected",[
      "==",["get","id"],""
    ]);
  }
}

el("mw-close").onclick = closeDetails;

document.addEventListener("keydown",e => {
  if (e.key === "Escape") closeDetails();
});

function focusWell(s) {
  if (!map || !s) return;

  const atlas = el("atlas");

  if (atlas && !atlas.hidden) {
    el("map-mode").click();
  }

  map.flyTo({
    center:[s.longitude,s.latitude],
    zoom:14,
    duration:document.documentElement.dataset.motion==='off'?0:950,
    offset:innerWidth > 820 ? [-100,0] : innerWidth > innerHeight ? [-Math.round(innerWidth*.2),0] : [0,-Math.min(90,innerHeight*.1)]
  });
}

el("mw-zoom").onclick = () => focusWell(selected);

el("mw-copy").onclick = async () => {
  if (!selected) return;

  const coordinates =
    `${selected.latitude}, ${selected.longitude}`;

  try {
    await navigator.clipboard.writeText(coordinates);
    el("mw-copy").textContent = "Copied";
  } catch {
    window.prompt("Station coordinates",coordinates);
  }
};

el("mw-search").oninput = e => {
  const q = e.target.value.trim().toLowerCase();

  const results = el("mw-results");
  results.replaceChildren();

  if (q.length < 2) return;

  const matches = stations.filter(s =>
    `${s.name} ${s.district} ${s.state}`
    .toLowerCase().includes(q)
  ).slice(0,40);

  for (const s of matches) {
    const button = document.createElement("button");

    button.textContent =
      `${s.name} · ${s.district}, ${s.state}`;

    button.onclick = () => {
      showStation(s);
      focusWell(s);
      results.replaceChildren();
      el("mw-search").value = "";
    };

    results.append(button);
  }

  if (!matches.length)
    results.textContent = "No matching wells";
};

function geojson() {
  return {
    type:"FeatureCollection",
    features:stations.map(s => ({
      type:"Feature",
      geometry:{
        type:"Point",
        coordinates:[s.longitude,s.latitude]
      },
      properties:{
        id:s.id,
        status:freshness(s),
        outlier:(s.quality==="outlier_extreme"||Math.abs(s.latest.levelMeters)>200)?1:0
      }
    }))
  };
}

function raiseWellLayers() {
  if (!map) return;
  for (const id of ["mw-depth-3d","mw-clusters","mw-cluster-count","mw-dots-low","mw-dots","mw-selected"]) {
    if (map.getLayer(id)) {
      try { map.moveLayer(id); } catch {}
    }
  }
}
window.mwRaiseWellLayers = raiseWellLayers;
window.__mwGetMap = () => map;
window.__mwGetStations = () => stations;

function drawWells() {
  if (!map || !stations.length) return;

  const data = geojson();

  if (map.getSource("mw-wells")) {
    map.getSource("mw-wells").setData(data);
    map.getSource("mw-wells-exact")?.setData(data);
    return;
  }

  // Clustered source for national/regional view (zoom < 9)
  map.addSource("mw-wells",{
    type:"geojson",
    data,
    cluster:true,
    clusterMaxZoom:8,
    clusterRadius:42
  });

  // Unclustered source for exact station rendering at EVERY zoom level (never disappears on deep zoom)
  map.addSource("mw-wells-exact",{
    type:"geojson",
    data
  });

  const dotPaint = {
    "circle-radius":[
      "interpolate",["linear"],["zoom"],
      3,3.5,
      6,5,
      9,6.5,
      12,8.5,
      15,10.5,
      19,12
    ],
    "circle-color":[
      "match",["get","status"],
      "Recent","#16a34a",
      "Delayed","#f59e0b",
      "#94a3b8"
    ],
    "circle-opacity":0.95,
    "circle-stroke-color":["case",["==",["get","outlier"],1],"#dc2626","#ffffff"],
    "circle-stroke-width":[
      "interpolate",["linear"],["zoom"],
      3,["case",["==",["get","outlier"],1],2.6,1],
      10,["case",["==",["get","outlier"],1],3,2]
    ]
  };

  map.addLayer({
    id:"mw-clusters",
    type:"circle",
    source:"mw-wells",
    maxzoom:9,
    filter:["has","point_count"],
    paint:{
      "circle-color":["step",["get","point_count"],"#0ea5a4",25,"#0284c7",100,"#0f4c81"],
      "circle-radius":["step",["get","point_count"],16,25,21,100,27],
      "circle-opacity":0.93,
      "circle-stroke-width":2.5,
      "circle-stroke-color":"#ffffff"
    }
  });

  map.addLayer({
    id:"mw-cluster-count",
    type:"symbol",
    source:"mw-wells",
    maxzoom:9,
    filter:["has","point_count"],
    layout:{
      "text-field":["get","point_count_abbreviated"],
      "text-font":["Open Sans Semibold"],
      "text-size":12,
      "text-allow-overlap":true,
      "text-ignore-placement":true
    },
    paint:{
      "text-color":"#ffffff"
    }
  });

  // Unclustered singletons visible while zoomed out (zoom < 9)
  map.addLayer({
    id:"mw-dots-low",
    type:"circle",
    source:"mw-wells",
    maxzoom:9,
    filter:["!",["has","point_count"]],
    paint:dotPaint
  });

  // Exact unclustered stations ALWAYS visible when zoomed in (zoom 9 to 22+)
  map.addLayer({
    id:"mw-dots",
    type:"circle",
    source:"mw-wells-exact",
    minzoom:9,
    paint:dotPaint
  });

  // Selected ring ALWAYS reads from unclustered exact source at every zoom
  map.addLayer({
    id:"mw-selected",
    type:"circle",
    source:"mw-wells-exact",
    filter:["==",["get","id"],selected?.id || ""],
    paint:{
      "circle-radius":[
        "interpolate",["linear"],["zoom"],
        3,9,
        9,12,
        14,15
      ],
      "circle-color":"#0284c7",
      "circle-stroke-width":3,
      "circle-stroke-color":"#ffffff"
    }
  });

  map.on("click", async e => {
    const dotLayers = ["mw-dots","mw-dots-low"].filter(id => map.getLayer(id));
    const hitRadius = 12;

    if (dotLayers.length) {
      const dotFeatures = map.queryRenderedFeatures([
        [e.point.x - hitRadius, e.point.y - hitRadius],
        [e.point.x + hitRadius, e.point.y + hitRadius]
      ], { layers: dotLayers });

      if (dotFeatures.length) {
        const ids = [...new Set(dotFeatures.map(f => f.properties.id))];
        const nearby = ids.map(id => stationIndex.get(id))
          .filter(Boolean)
          .sort((a,b) => {
            const p = map.project([a.longitude,a.latitude]);
            const q = map.project([b.longitude,b.latitude]);
            return p.dist(e.point) - q.dist(e.point);
          });
        if (nearby.length) {
          showStation(nearby[0], nearby);
          return;
        }
      }
    }

    // Cluster click handling using MapLibre GL JS v4 Promise API (NOT v3 callback!)
    const clusterLayers = ["mw-clusters","mw-cluster-count"].filter(id => map.getLayer(id));
    if (clusterLayers.length) {
      const clusterFeatures = map.queryRenderedFeatures([
        [e.point.x - 10, e.point.y - 10],
        [e.point.x + 10, e.point.y + 10]
      ], { layers: clusterLayers });

      if (clusterFeatures.length) {
        const cluster = clusterFeatures[0];
        const clusterId = cluster.properties?.cluster_id;
        const src = map.getSource("mw-wells");
        if (clusterId != null && src) {
          try {
            const zoom = await src.getClusterExpansionZoom(clusterId);
            const targetZoom = Math.min(Math.max((zoom ?? 9) + 0.5, map.getZoom() + 1.5), 14);
            map.easeTo({
              center: cluster.geometry.coordinates,
              zoom: targetZoom,
              duration: document.documentElement.dataset.motion === "off" ? 0 : 450
            });
          } catch {
            // Fallback: list cluster leaves directly if expansion zoom fails
            try {
              const leaves = await src.getClusterLeaves(clusterId, 20, 0);
              const group = leaves.map(f => stationIndex.get(f.properties?.id)).filter(Boolean);
              if (group.length) showStation(group[0], group);
            } catch {}
          }
          return;
        }
      }
    }

    // 3D column click fallback when fill-extrusion layer is active
    if (map.getLayer("mw-depth-3d")) {
      const cols = map.queryRenderedFeatures([
        [e.point.x - 6, e.point.y - 6],
        [e.point.x + 6, e.point.y + 6]
      ], { layers: ["mw-depth-3d"] });
      const id = cols[0]?.properties?.id;
      if (id && stationIndex.has(id)) {
        const s = stationIndex.get(id);
        const same = stations.filter(x => x.latitude === s.latitude && x.longitude === s.longitude);
        showStation(s, same.length ? same : [s]);
      }
    }
  });

  map.on("mousemove", e => {
    const layers = ["mw-dots","mw-dots-low","mw-clusters","mw-cluster-count","mw-depth-3d"]
      .filter(id => map.getLayer(id));
    if (!layers.length) return;
    const hit = map.queryRenderedFeatures(e.point, { layers });
    map.getCanvas().style.cursor = hit.length ? "pointer" : "";
  });

  raiseWellLayers();
}

window.installNationalWells = instance => {
  map = instance;

  const atlas = el("atlas");

  if (atlas) atlas.hidden = true;

  setTimeout(() => {
    const mode = el("map-mode");

    if (mode) mode.textContent = "District map";

    map.resize();

    map.fitBounds(
      [[68,6],[98,37]],
      {padding:45,duration:0}
    );

    drawWells();
  },0);
};

async function fetchShared(force = false) {
  if (!force && window.__mwDataPromise) return window.__mwDataPromise;
  const task = (async () => {
    for (const path of ["/api/v1/india/latest","/data/national-wells.json"]) {
      try {
        const response = await fetch(path);
        if (!response.ok) continue;
        const data = await response.json();
        if (!Array.isArray(data.stations) || !data.stations.length) continue;
        return { ...data, __endpoint: path };
      } catch (error) {
        console.warn("Well data unavailable",path,error);
      }
    }
    return null;
  })();
  window.__mwDataPromise = task;
  return task;
}
window.__mwGetData = fetchShared;

async function load(force = false) {
  try {
    const data = await fetchShared(force);
    if (!data) throw new Error("All endpoints unavailable");

    const valid = data.stations.filter(s =>
      s.id &&
      Number.isFinite(s.latitude) &&
      Number.isFinite(s.longitude) &&
      Number.isFinite(s.latest?.levelMeters) &&
      Number.isFinite(Date.parse(s.latest.observedAt))
    );

    if (!valid.length) throw new Error("No valid station records");

    stationIndex.clear();

    valid.forEach(s => stationIndex.set(s.id,s));

    stations = [...stationIndex.values()];

    const states = new Set(stations.map(s => s.state));
    const districts = new Set(
      stations.map(s => s.state + "|" + s.district)
    );
    const outliers = stations.filter(s => s.quality === "outlier_extreme" || Math.abs(s.latest.levelMeters) > 200).length;
    const viaLabel = data.__endpoint === "/api/v1/india/latest" ? "API" : "Snapshot";

    el("mw-count").textContent =
      stations.length.toLocaleString("en-IN") + " wells";

    el("mw-coverage").textContent =
      `${states.size} states / UTs · ${districts.size} districts` + (outliers ? ` · ${outliers} flagged` : "");

    el("mw-generated").textContent =
      viaLabel + " · " +
      (data.complete === false ? "Partial · " : "") +
      (data.stale ? "Cached · " : "") +
      (data.importedAt
        ? "Updated " +
          format.format(new Date(data.importedAt)) + " IST"
        : "NWDP observations");

    drawWells();

    if (selected && stationIndex.has(selected.id))
      showStation(stationIndex.get(selected.id));

    return;
  } catch (error) {
    console.warn("Well data unavailable",error);
  }

  el("mw-count").textContent =
    stations.length ? "Saved readings" : "Data unavailable";

  el("mw-generated").textContent =
    "Unable to refresh groundwater observations.";
}

load(false);
setInterval(() => load(true),15*60*1000);

})();
