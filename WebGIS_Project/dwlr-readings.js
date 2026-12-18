const select = document.getElementById('dwlr-station');
const reading = document.getElementById('dwlr-reading');
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
});
const wells = new Map();
let district = '';

function renderStations() {
  const selected = select.value;
  const visible = [...wells.values()].filter(station =>
    !district || (station.district + ' · GA').toUpperCase() === district.toUpperCase());
  select.disabled = !visible.length;
  if (!visible.length) {
    select.replaceChildren(new Option('Wells unavailable'));
    reading.textContent = district ? 'No readings available for ' + district : 'No groundwater readings are available.';
    return;
  }
  select.replaceChildren(...visible.map(station =>
    new Option(station.name + ' (' + station.district + ')', station.id)));
  if (visible.some(station => station.id === selected)) select.value = selected;
  displayReading();
}

document.addEventListener('district-selected', event => {
  district = event.detail;
  renderStations();
});

function displayReading() {
  const station = wells.get(select.value);
  if (!station) return;
  const { observedAt, levelMeters } = station.latest;
  const label = station.saved ? 'Saved reading' : 'NWDP reading';
  reading.textContent = levelMeters + ' m · Recorded ' + dateFormat.format(new Date(observedAt)) +
    ' IST · ' + label + ' · ' + station.source;
}

async function updateReadings(path, saved) {
  const response = await fetch(path, { cache: 'no-cache', signal: AbortSignal.timeout(24000) });
  if (!response.ok) throw new Error('Telemetry HTTP ' + response.status);
  const data = await response.json();
  if (!Array.isArray(data.stations) || !data.stations.length) throw new Error('No stations');
  for (const station of data.stations) {
    if (!station.id || !Number.isFinite(station.latest?.levelMeters) ||
        !Number.isFinite(Date.parse(station.latest.observedAt))) continue;
    const previous = wells.get(station.id);
    if (previous && previous.latest.observedAt > station.latest.observedAt) continue;
    wells.set(station.id, { ...station, saved: saved || data.stale, source: data.source });
  }
  if (!wells.size) throw new Error('No usable readings');
  renderStations();
}

async function refresh() {
  for (const station of wells.values()) station.saved = true;
  try {
    await updateReadings('/api/v1/goa/latest', false);
  } catch (error) {
    console.warn('NWDP refresh unavailable', error.message);
    if (wells.size) displayReading();
    else {
      select.replaceChildren(new Option('Wells unavailable'));
      reading.textContent = 'No groundwater readings are available.';
    }
  }
}

select.addEventListener('change', displayReading);
updateReadings('data/dwlr-latest.json', true)
  .catch(error => console.warn('Saved readings unavailable', error.message))
  .then(refresh);
setInterval(refresh, 15 * 60 * 1000);
