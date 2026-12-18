import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(
  new URL("../../../WebGIS_Project/data/national-wells.json",
    import.meta.url), "utf8"
));

export default function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }

  const url = new URL(req.url, "https://localhost");

  const state = url.searchParams.get("state")?.toLowerCase();
  const district = url.searchParams.get("district")?.toLowerCase();

  const stations = data.stations.filter(s =>
    (!state || s.state.toLowerCase() === state) &&
    (!district || s.district.toLowerCase() === district)
  );

  const now = Date.now();

  const results = stations.map(s => {
    const age = (now - Date.parse(s.latest.observedAt))
      / 3600000;

    return {
      ...s,
      ageHours: Math.round(age * 10) / 10,
      status: age <= 12 ? "Recent"
        : age <= 48 ? "Delayed" : "Stale"
    };
  });

  res.setHeader("Cache-Control",
    "public, max-age=60, s-maxage=600");

  res.status(200).json({
    source: data.source,
    importedAt: data.importedAt,
    complete: data.complete,
    count: results.length,
    stations: results
  });
}
