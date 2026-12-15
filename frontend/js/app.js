const API = '/api';

const mapa = L.map('mapa').setView([-9.2940, -75.9980], 15);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(mapa);

const listaEl = document.getElementById('lista-edificios');
const detalleEl = document.getElementById('detalle-edificio');

async function cargarEdificios() {
  const res = await fetch(`${API}/edificios`);
  const edificios = await res.json();

  listaEl.innerHTML = '';
  edificios.forEach(ed => {
    const marker = L.marker([ed.lat, ed.lng]).addTo(mapa);
    marker.bindPopup(`<strong>${ed.nombre}</strong><br>${ed.direccion}`);
    marker.on('click', () => mostrarEdificio(ed.id));

    const item = document.createElement('div');
    item.className = 'edif-item';
    item.innerHTML = `<div class="nombre">${ed.nombre}</div><div class="direccion">${ed.direccion}</div>`;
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

  let html = `<h2>${ed.nombre}</h2><p class="hint">${ed.direccion}</p>`;

  if (ed.departamentos.length === 0) {
    html += '<p>No hay departamentos publicados en este edificio todavía.</p>';
  }

  ed.departamentos.forEach(d => {
    html += `
      <div class="depa-card">
        <div class="precio">S/ ${Number(d.precio).toLocaleString('es-PE')}</div>
        <div class="meta">Piso ${d.piso} · Dpto. ${d.numero} · ${d.area_m2} m² · ${d.habitaciones} hab · ${d.banos} baño(s)</div>
        <span class="estado ${d.estado}">${d.estado}</span>
        <!-- VULNERABILIDAD: "descripcion" viene del usuario y se inserta con
             innerHTML sin ningún escape -> cualquier HTML/JS guardado aquí
             se ejecuta en el navegador de quien visite esta página (XSS almacenado). -->
        <p>${d.descripcion}</p>
      </div>`;
  });

  detalleEl.innerHTML = html;
}

cargarEdificios();
