async function displayDistricts() {
  const svg = document.querySelector('#district-map');
  const status = document.querySelector('#district-status');
  const input = document.querySelector('#district-search');
  const list = document.querySelector('#district-names');
  const response = await fetch('data/districts.json');
  if (!response.ok) throw new Error('Missing district boundaries');
  const districts = await response.json();
  const initial = svg.getAttribute('viewBox');
  let selected;
  function focusDistrict(district) {
    document.querySelector('#atlas').hidden = false;
    document.querySelector('#map-mode').textContent = 'Satellite';
    selected?.removeAttribute('fill');
    selected = district?.element;
    input.value = district?.name ?? '';
    status.textContent = district?.name ?? districts.length + ' districts';
    document.dispatchEvent(new CustomEvent('district-selected', { detail: district?.name ?? '' }));
    if (!selected) return svg.setAttribute('viewBox', initial);
    selected.setAttribute('fill', '#18a393');
    const { x, y, width, height } = selected.getBBox();
    const margin = Math.max(width, height) * 0.55;
    svg.setAttribute('viewBox', [x - margin, y - margin, width + 2 * margin, height + 2 * margin].join(' '));
  }
  for (const district of districts) {
    const element = document.createElementNS(svg.namespaceURI, 'path');
    district.element = element;
    element.setAttribute('d', district.path);
    element.style.cursor = 'pointer';
    element.addEventListener('click', () => focusDistrict(district));
    svg.append(element);
    list.append(new Option(district.name));
  }
  function search() {
    const term = input.value.trim().toLowerCase();
    if (!term) return focusDistrict(null);
    const match = districts.find(district => district.name.toLowerCase().startsWith(term));
    if (match) focusDistrict(match);
    else status.textContent = 'District not found';
  }
  input.onchange = search;
  input.onkeydown = event => {
    if (event.key === 'Enter') search();
  };
  document.querySelector('#reset-district').onclick = () => focusDistrict(null);
  focusDistrict(null);
}

displayDistricts().catch(() => {
  document.querySelector('#district-status').textContent = 'District map unavailable';
});
