const API = '/api';
const ESTADOS = ['disponible', 'reservado', 'vendido'];

let usuario = null; // agente que inició sesión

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

  usuario = data.usuario;
  localStorage.setItem('depas_token', data.token);
  document.getElementById('form-login').style.display = 'none';
  document.getElementById('panel-agente').style.display = 'block';
  cargarEdificiosSelect();
  cargarMisDepartamentos();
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
  if (res.ok) cargarMisDepartamentos();
}

// Muestra los departamentos que el usuario puede editar: los suyos o, si es admin,
// todos. Es solo comodidad: quien autoriza cada cambio es la API.
async function cargarMisDepartamentos() {
  const [departamentos, edificios] = await Promise.all(
    ['departamentos', 'edificios'].map(async ruta => (await fetch(`${API}/${ruta}`)).json())
  );
  const nombres = new Map(edificios.map(e => [e.id, e.nombre]));
  const editables = departamentos.filter(d => usuario.rol === 'admin' || d.agente_id === usuario.id);

  const contenedor = document.getElementById('mis-departamentos');
  contenedor.replaceChildren(...editables.map(d => {
    // Todo se inserta como texto, nunca como HTML (evita XSS almacenado).
    const fila = document.createElement('label');
    fila.className = 'fila-estado';
    const nombre = document.createElement('span');
    nombre.textContent = `${nombres.get(d.edificio_id)} · Dpto. ${d.numero}`;
    const select = document.createElement('select');
    select.append(...ESTADOS.map(e => new Option(e, e)));
    select.value = d.estado;
    select.addEventListener('change', () => cambiarEstado(d, select));
    fila.append(nombre, select);
    return fila;
  }));
  if (editables.length === 0) contenedor.textContent = 'Todavía no has publicado departamentos.';
}

async function cambiarEstado(depa, select) {
  const msg = document.getElementById('estado-msg');
  const nuevo = select.value;
  select.disabled = true;
  try {
    // PUT reemplaza todos los datos, así que se parte de los actuales.
    const actual = await fetch(`${API}/departamentos/${depa.id}`);
    if (!actual.ok) throw new Error((await actual.json()).error);
    const res = await fetch(`${API}/departamentos/${depa.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ ...(await actual.json()), estado: nuevo })
    });
    if (!res.ok) throw new Error((await res.json()).error);
    depa.estado = nuevo;
    msg.textContent = `Dpto. ${depa.numero}: ahora está ${nuevo}`;
  } catch (err) {
    select.value = depa.estado;
    msg.textContent = `No se pudo cambiar el estado: ${err.message}`;
  } finally {
    select.disabled = false;
  }
}

// Los eventos se asignan aquí y no con onclick en el HTML, porque la CSP bloquea
// el JavaScript en línea.
document.getElementById('btn-login').addEventListener('click', login);
document.getElementById('btn-publicar').addEventListener('click', crearDepartamento);
