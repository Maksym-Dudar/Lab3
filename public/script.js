const form = document.getElementById('station-form');
const messageEl = document.getElementById('form-message');
const listEl = document.getElementById('stations-list');
const locationSelect = document.getElementById('location');
const latInput = document.getElementById('lat');
const lngInput = document.getElementById('lng');

const filterType = document.getElementById('filter-type');
const filterPower = document.getElementById('filter-power');
const filterLocation = document.getElementById('filter-location');

let stations = [];

const map = L.map('map', { scrollWheelZoom: false }).setView([50.4501, 30.5234], 6);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

const markersLayer = L.layerGroup().addTo(map);

function setMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.style.color = isError ? '#b94722' : '#2b6b3f';
}

function updateLatLng() {
  const option = locationSelect.options[locationSelect.selectedIndex];
  const lat = option?.dataset?.lat;
  const lng = option?.dataset?.lng;
  latInput.value = lat || '';
  lngInput.value = lng || '';
  if (lat && lng) {
    map.setView([Number(lat), Number(lng)], 11);
  }
}

function applyFilters(items) {
  const typeValue = filterType.value;
  const powerValue = Number(filterPower.value || 0);
  const locationValue = filterLocation.value.trim().toLowerCase();

  return items.filter((item) => {
    const matchesType = typeValue === 'all' || item.type === typeValue;
    const matchesPower = item.power >= powerValue;
    const matchesLocation = !locationValue || item.location.toLowerCase().includes(locationValue);
    return matchesType && matchesPower && matchesLocation;
  });
}

function renderList(items) {
  if (!items.length) {
    listEl.innerHTML = '<p>Станції не знайдено. Спробуйте змінити фільтр або додайте нову.</p>';
    return;
  }

  listEl.innerHTML = items.map((station) => {
    return `
      <article class="station">
        <div class="station__title">${station.location} • ${station.type}</div>
        <div class="station__meta">
          <span>Адреса: ${station.address}</span>
          <span>Потужність: ${station.power} кВт</span>
          <span>Додано: ${new Date(station.createdAt).toLocaleString('uk-UA')}</span>
        </div>
        <div class="station__actions">
          <button data-id="${station.id}">Видалити</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderMarkers(items) {
  markersLayer.clearLayers();

  const markers = items
    .filter((station) => Number.isFinite(station.lat) && Number.isFinite(station.lng) && station.lat !== 0 && station.lng !== 0)
    .map((station) => {
      return L.marker([station.lat, station.lng])
        .bindPopup(`<strong>${station.location}</strong><br>${station.address}<br>${station.power} кВт`)
        .addTo(markersLayer);
    });

  if (markers.length) {
    const group = L.featureGroup(markers);
    map.fitBounds(group.getBounds().pad(0.3));
  } else {
    map.setView([50.4501, 30.5234], 6);
  }
}

function render() {
  const filtered = applyFilters(stations);
  renderList(filtered);
  renderMarkers(filtered);
}

async function fetchStations() {
  const response = await fetch('/api/stations');
  stations = await response.json();
  render();
}

async function addStation(payload) {
  const response = await fetch('/api/stations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Помилка збереження');
  }
  return data;
}

async function deleteStation(id) {
  const response = await fetch(`/api/stations/${id}`, {
    method: 'DELETE'
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Помилка видалення');
  }
  return data;
}

locationSelect.addEventListener('change', updateLatLng);

[filterType, filterPower, filterLocation].forEach((input) => {
  input.addEventListener('input', render);
});

listEl.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  try {
    await deleteStation(button.dataset.id);
    setMessage('Станцію видалено.');
    await fetchStations();
  } catch (error) {
    setMessage(error.message, true);
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('');

  const payload = {
    location: form.location.value,
    address: form.address.value,
    type: form.type.value,
    power: form.power.value,
    lat: form.lat.value,
    lng: form.lng.value
  };

  try {
    await addStation(payload);
    form.reset();
    updateLatLng();
    setMessage('Станцію додано.');
    await fetchStations();
  } catch (error) {
    setMessage(error.message, true);
  }
});

updateLatLng();
fetchStations();
