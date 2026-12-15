const API = '/api';

function token() { return localStorage.getItem('depas_token'); }

async function login() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  const msg = document.getElementById('login-msg');

  if (!res.ok) {
    msg.textContent = data.error || 'No se pudo iniciar sesión';
    return;
  }

  localStorage.setItem('depas_token', data.token);
  document.getElementById('form-login').style.display = 'none';
  document.getElementById('panel-agente').style.display = 'block';
  cargarEdificiosSelect();
}

async function cargarEdificiosSelect() {
  const res = await fetch(`${API}/edificios`);
  const edificios = await res.json();
  const select = document.getElementById('depa-edificio');
  // new Option() inserta el nombre como texto, nunca como HTML (evita XSS almacenado).
  select.replaceChildren(...edificios.map(e => new Option(e.nombre, e.id)));
}

async function crearDepartamento() {
  const body = {
    edificio_id: document.getElementById('depa-edificio').value,
    piso: document.getElementById('depa-piso').value,
    numero: document.getElementById('depa-numero').value,
    area_m2: document.getElementById('depa-area').value,
    habitaciones: document.getElementById('depa-hab').value,
    banos: document.getElementById('depa-banos').value,
    precio: document.getElementById('depa-precio').value,
    descripcion: document.getElementById('depa-desc').value
  };

  const res = await fetch(`${API}/departamentos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  document.getElementById('depa-msg').textContent = res.ok
    ? `Departamento publicado (id ${data.id})`
    : (data.error || 'Error al publicar');
}

// Los eventos se asignan aquí y no con onclick en el HTML, porque la CSP bloquea
// el JavaScript en línea.
document.getElementById('btn-login').addEventListener('click', login);
document.getElementById('btn-publicar').addEventListener('click', crearDepartamento);
