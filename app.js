const STORAGE_KEY = 'greenflow_crm_v1';

const initialState = {
  gardeners: [],
  services: [],
  requests: []
};

const state = loadState();

const gardenerForm = document.getElementById('gardenerForm');
const serviceForm = document.getElementById('serviceForm');
const requestForm = document.getElementById('requestForm');
const statusFilter = document.getElementById('statusFilter');

const gardenersList = document.getElementById('gardenersList');
const servicesList = document.getElementById('servicesList');
const requestsList = document.getElementById('requestsList');

const gardenerSelect = document.getElementById('gardenerSelect');
const serviceSelect = document.getElementById('serviceSelect');

const kpiGardeners = document.getElementById('kpiGardeners');
const kpiServices = document.getElementById('kpiServices');
const kpiActive = document.getElementById('kpiActive');
const kpiCloseRate = document.getElementById('kpiCloseRate');

gardenerForm.addEventListener('submit', handleGardenerSubmit);
serviceForm.addEventListener('submit', handleServiceSubmit);
requestForm.addEventListener('submit', handleRequestSubmit);
statusFilter.addEventListener('change', renderAll);

renderAll();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialState);
    const parsed = JSON.parse(raw);
    return {
      gardeners: Array.isArray(parsed.gardeners) ? parsed.gardeners : [],
      services: Array.isArray(parsed.services) ? parsed.services : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : []
    };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function handleGardenerSubmit(event) {
  event.preventDefault();
  const formData = new FormData(gardenerForm);

  const name = String(formData.get('name') || '').trim();
  const zone = String(formData.get('zone') || '').trim();
  const specialty = String(formData.get('specialty') || '').trim();

  if (!name || !zone || !specialty) return;

  state.gardeners.push({
    id: createId('gardener'),
    name,
    zone,
    specialty,
    createdAt: new Date().toISOString()
  });

  gardenerForm.reset();
  saveAndRender();
}

function handleServiceSubmit(event) {
  event.preventDefault();
  const formData = new FormData(serviceForm);

  const title = String(formData.get('title') || '').trim();
  const category = String(formData.get('category') || '').trim();
  const price = Number(formData.get('price'));

  if (!title || !category || !Number.isFinite(price) || price <= 0) return;

  state.services.push({
    id: createId('service'),
    title,
    category,
    price,
    createdAt: new Date().toISOString()
  });

  serviceForm.reset();
  saveAndRender();
}

function handleRequestSubmit(event) {
  event.preventDefault();
  const formData = new FormData(requestForm);

  const gardenerId = String(formData.get('gardenerId') || '');
  const serviceId = String(formData.get('serviceId') || '');
  const date = String(formData.get('date') || '');

  if (!gardenerId || !serviceId || !date) return;

  const gardener = state.gardeners.find((g) => g.id === gardenerId);
  const service = state.services.find((s) => s.id === serviceId);
  if (!gardener || !service) return;

  state.requests.push({
    id: createId('request'),
    gardenerId,
    serviceId,
    date,
    status: 'pendiente',
    createdAt: new Date().toISOString()
  });

  requestForm.reset();
  saveAndRender();
}

function changeRequestStatus(requestId, nextStatus) {
  const request = state.requests.find((r) => r.id === requestId);
  if (!request) return;
  request.status = nextStatus;
  saveAndRender();
}

function removeRequest(requestId) {
  state.requests = state.requests.filter((r) => r.id !== requestId);
  saveAndRender();
}

function saveAndRender() {
  saveState();
  renderAll();
}

function renderAll() {
  renderGardeners();
  renderServices();
  renderRequestSelectors();
  renderRequests();
  renderKpis();
}

function renderGardeners() {
  gardenersList.innerHTML = state.gardeners
    .map(
      (g) => `
      <li>
        <strong>${escapeHtml(g.name)}</strong><br />
        Zona: ${escapeHtml(g.zone)} · Especialidad: ${escapeHtml(g.specialty)}
      </li>`
    )
    .join('');
}

function renderServices() {
  servicesList.innerHTML = state.services
    .map(
      (s) => `
      <li>
        <strong>${escapeHtml(s.title)}</strong><br />
        ${escapeHtml(s.category)} · $${Number(s.price).toLocaleString('es-AR')} / jornada
      </li>`
    )
    .join('');
}

function renderRequestSelectors() {
  const gardenersOptions = state.gardeners
    .map((g) => `<option value="${g.id}">${escapeHtml(g.name)} (${escapeHtml(g.zone)})</option>`)
    .join('');

  const servicesOptions = state.services
    .map((s) => `<option value="${s.id}">${escapeHtml(s.title)} - $${Number(s.price).toLocaleString('es-AR')}</option>`)
    .join('');

  gardenerSelect.innerHTML = `<option value="">Selecciona jardinero</option>${gardenersOptions}`;
  serviceSelect.innerHTML = `<option value="">Selecciona servicio</option>${servicesOptions}`;
}

function renderRequests() {
  const filter = statusFilter.value;

  const visibleRequests = state.requests.filter((r) => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  requestsList.innerHTML = visibleRequests
    .map((r) => {
      const gardener = state.gardeners.find((g) => g.id === r.gardenerId);
      const service = state.services.find((s) => s.id === r.serviceId);

      return `
      <article class="request-card">
        <header>
          <strong>${escapeHtml(service?.title || 'Servicio eliminado')}</strong>
          <span class="badge ${r.status}">${escapeHtml(r.status)}</span>
        </header>
        <p><strong>Jardinero:</strong> ${escapeHtml(gardener?.name || 'Jardinero eliminado')}</p>
        <p><strong>Fecha:</strong> ${escapeHtml(r.date)}</p>
        <div class="actions">
          <button type="button" onclick="window.crmActions.changeStatus('${r.id}','confirmada')">Confirmar</button>
          <button type="button" onclick="window.crmActions.changeStatus('${r.id}','completada')">Completar</button>
          <button type="button" onclick="window.crmActions.changeStatus('${r.id}','cancelada')">Cancelar</button>
          <button type="button" onclick="window.crmActions.removeRequest('${r.id}')">Eliminar</button>
        </div>
      </article>`;
    })
    .join('');

  if (!visibleRequests.length) {
    requestsList.innerHTML = '<p>No hay solicitudes para el filtro seleccionado.</p>';
  }
}

function renderKpis() {
  const totalRequests = state.requests.length;
  const completed = state.requests.filter((r) => r.status === 'completada').length;
  const active = state.requests.filter((r) => r.status === 'pendiente' || r.status === 'confirmada').length;
  const closeRate = totalRequests ? Math.round((completed / totalRequests) * 100) : 0;

  kpiGardeners.textContent = String(state.gardeners.length);
  kpiServices.textContent = String(state.services.length);
  kpiActive.textContent = String(active);
  kpiCloseRate.textContent = `${closeRate}%`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

window.crmActions = {
  changeStatus: changeRequestStatus,
  removeRequest
};
