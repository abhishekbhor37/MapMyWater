(() => {
  const select = document.getElementById("dwlr-station");
  const reading = document.getElementById("dwlr-reading");
  const panel = document.getElementById("dwlr-readings");

  const state = document.createElement("select");
  const district = document.createElement("select");
  const summary = document.createElement("div");

  state.setAttribute("aria-label", "State");
  district.setAttribute("aria-label", "District");

  panel.prepend(summary, state, district);

  panel.style.width = "285px";
  panel.style.maxHeight = "65vh";
  panel.style.overflowY = "auto";

  summary.style.cssText =
    "font-weight:700;color:#075985;margin-bottom:10px";

  reading.style.cssText =
    "font-size:13px;line-height:1.6;margin-top:8px";

  for (const el of [state, district, select]) {
    el.style.cssText =
      "width:100%;padding:7px;margin:4px 0;" +
      "border:1px solid #cbd5e1;border-radius:6px;" +
      "background:white;color:#17324d";
  }

  let stations = [];
  let visible = [];
  let map;

  const dateFormat = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short"
  });

  function status(s) {
    const age = (Date.now() -
      Date.parse(s.latest.observedAt)) / 3600000;

    return age <= 12 ? "Recent" :
      age <= 48 ? "Delayed" : "Stale";
  }

  function options(el, values, label) {
    el.replaceChildren(new Option(label, ""));

    for (const v of [...new Set(values)].filter(Boolean).sort()) {
      el.add(new Option(v, v));
    }
  }

  function updateDistricts() {
    const filtered = stations.filter(s =>
      !state.value || s.state === state.value);

    options(district,
      filtered.map(s => s.district),
      "All districts");
  }

  function showStation(s, zoom = true) {
    if (!s) return;

    select.value = s.id;

    const details = [
      s.name,
      s.district + ", " + s.state,
      "Groundwater level: " + s.latest.levelMeters + " m",
      "Recorded: " +
        dateFormat.format(new Date(s.latest.observedAt)) +
        " IST",
      "Status: " + status(s),
      "Agency: " + s.agency
    ];

    reading.replaceChildren();

    details.forEach((line, i) => {
      const el = document.createElement(i === 0 ? "strong" : "div");
      el.textContent = line;
      reading.append(el);
    });

    if (map && zoom) {
      map.flyTo({
        center: [s.longitude, s.latitude],
        zoom: 13,
        duration: 1000
      });
    }
  }

  function updateMap() {
    if (!map || !map.getSource("national-dwlr")) return;

    map.getSource("national-dwlr").setData({
      type: "FeatureCollection",
      features: visible.map(s => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [s.longitude, s.latitude]
        },
        properties: {
          id: s.id,
          name: s.name,
          status: status(s)
        }
      }))
    });
  }

  function render(fit = false) {
    visible = stations.filter(s =>
      (!state.value || s.state === state.value) &&
      (!district.value || s.district === district.value)
    );

    summary.textContent =
      visible.length.toLocaleString("en-IN") +
      " of " + stations.length.toLocaleString("en-IN") +
      " DWLR stations";

    select.replaceChildren(new Option("Select a well", ""));

    const fragment = document.createDocumentFragment();

    for (const s of visible) {
      fragment.append(new Option(
        s.name + " - " + s.district, s.id
      ));
    }

    select.append(fragment);
    select.disabled = !visible.length;

    reading.textContent =
      "Select a well or map marker to view readings.";

    updateMap();

    if (map && fit && visible.length) {
      const bounds = new maplibregl.LngLatBounds();

      visible.forEach(s =>
        bounds.extend([s.longitude, s.latitude]));

      map.fitBounds(bounds, {
        padding: 70,
        maxZoom: 12,
        duration: 900
      });
    }
  }

  state.onchange = () => {
    updateDistricts();
    render(true);
  };

  district.onchange = () => render(true);

  select.onchange = () => {
    showStation(stations.find(s => s.id === select.value));
  };

  window.installNationalWells = function(instance) {
    map = instance;

    if (map.getSource("national-dwlr")) return;

    map.addSource("national-dwlr", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: []
      },
      cluster: true,
      clusterRadius: 45,
      clusterMaxZoom: 13
    });

    map.addLayer({
      id: "dwlr-clusters",
      type: "circle",
      source: "national-dwlr",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": [
          "step", ["get", "point_count"],
          "#0284c7", 30, "#0369a1", 100, "#164e63"
        ],
        "circle-radius": [
          "step", ["get", "point_count"],
          12, 30, 17, 100, 23
        ],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff"
      }
    });

    map.addLayer({
      id: "dwlr-points",
      type: "circle",
      source: "national-dwlr",
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-radius": 6,
        "circle-color": [
          "match", ["get", "status"],
          "Recent", "#16a34a",
          "Delayed", "#f59e0b",
          "#64748b"
        ],
        "circle-stroke-width": 1.5,
        "circle-stroke-color": "#ffffff"
      }
    });

    map.on("click", "dwlr-clusters", e => {
      const feature = e.features[0];

      map.easeTo({
        center: feature.geometry.coordinates,
        zoom: Math.min(map.getZoom() + 2, 15)
      });

      reading.textContent =
        feature.properties.point_count +
        " stations in this cluster.";
    });

    map.on("click", "dwlr-points", e => {
      const ids = new Set(e.features.map(f => f.properties.id));
      const matches = visible.filter(s => ids.has(s.id));

      if (matches.length === 1) {
        showStation(matches[0], false);
        return;
      }

      select.replaceChildren(
        new Option("Select a nearby station", ""),
        ...matches.map(s => new Option(s.name, s.id))
      );

      reading.textContent =
        matches.length + " nearby stations. Select a well.";
    });

    for (const layer of ["dwlr-clusters", "dwlr-points"]) {
      map.on("mouseenter", layer, () => {
        map.getCanvas().style.cursor = "pointer";
      });

      map.on("mouseleave", layer, () => {
        map.getCanvas().style.cursor = "";
      });
    }

    updateMap();
  };

  async function load() {
    for (const path of [
      "/api/v1/india/latest",
      "/data/national-wells.json"
    ]) {
      try {
        const response = await fetch(path);

        if (!response.ok) throw new Error(response.status);

        const data = await response.json();

        if (!data.stations?.length) continue;

        stations = data.stations.sort((a, b) =>
          a.name.localeCompare(b.name));

        options(state,
          stations.map(s => s.state),
          "All India");

        updateDistricts();
        render();

        if (!data.complete) {
          const notice = document.createElement("small");
          notice.textContent =
            "Partial national coverage. Check observation dates.";
          panel.append(notice);
        }

        return;

      } catch (error) {
        console.warn("DWLR data error:", error);
      }
    }

    summary.textContent = "Station data unavailable";
  }

  load();
})();
