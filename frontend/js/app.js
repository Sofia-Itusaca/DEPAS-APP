const API = '/api';

const mapa = L.map('mapa').setView([-9.2940, -75.9980], 15);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(mapa);

const listaEl = document.getElementById('lista-edificios');
const detalleEl = document.getElementById('detalle-edificio');

// CORRECCIÓN (XSS almacenado): todo texto que viene de la base de datos
// (nombre, dirección, descripción) pasa por esta función antes de insertarse
// en el HTML, así que un payload tipo "<img onerror=...>" se muestra como
// texto plano en vez de ejecutarse como código.
function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

async function cargarEdificios() {
  const res = await fetch(`${API}/edificios`);
  const edificios = await res.json();

  listaEl.innerHTML = '';
  edificios.forEach(ed => {
    const marker = L.marker([ed.lat, ed.lng]).addTo(mapa);
    marker.bindPopup(`<strong>${escapeHtml(ed.nombre)}</strong><br>${escapeHtml(ed.direccion)}`);
    marker.on('click', () => mostrarEdificio(ed.id));

    const item = document.createElement('div');
    item.className = 'edif-item';
    item.innerHTML = `<div class="nombre">${escapeHtml(ed.nombre)}</div><div class="direccion">${escapeHtml(ed.direccion)}</div>`;
    item.addEventListener('click', () => {
      mapa.setView([ed.lat, ed.lng], 17);
      mostrarEdificio(ed.id);
    });
    listaEl.appendChild(item);
  });
}

async function mostrarEdificio(id) {
  const res = await fetch(`${API}/edificios/${id}`);
  const ed = await res.json();

  let html = `<h2>${escapeHtml(ed.nombre)}</h2><p class="hint">${escapeHtml(ed.direccion)}</p>`;

  if (ed.departamentos.length === 0) {
    html += '<p>No hay departamentos publicados en este edificio todavía.</p>';
  }

  ed.departamentos.forEach(d => {
    html += `
      <div class="depa-card">
        <div class="precio">S/ ${Number(d.precio).toLocaleString('es-PE')}</div>
        <div class="meta">Piso ${d.piso} · Dpto. ${escapeHtml(d.numero)} · ${d.area_m2} m² · ${d.habitaciones} hab · ${d.banos} baño(s)</div>
        <span class="estado ${escapeHtml(d.estado)}">${escapeHtml(d.estado)}</span>
        <p>${escapeHtml(d.descripcion)}</p>
      </div>`;
  });

  detalleEl.innerHTML = html;
}

cargarEdificios();
