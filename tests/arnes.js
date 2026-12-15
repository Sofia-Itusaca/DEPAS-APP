// Utilidades comunes del arnés. Las pruebas están en los archivos *.test.js.
const { chromium } = require('playwright-core');

const CLAVES = {
  rosa: ['rosa@inmoselva.pe', 'rosa2024'],
  jhon: ['jhon@inmoselva.pe', 'jhon2024']
};

// Servidor que se va a probar. Debe estar recién iniciado y con los datos de ejemplo.
async function iniciar() {
  const base = process.env.BASE_URL || 'http://localhost:3000';
  const res = await fetch(`${base}/api/edificios`).catch(() => null);
  if (!res?.ok) throw new Error(`No hay respuesta en ${base}. Inicia la aplicación primero.`);
  return { base, detener: async () => {} };
}

async function pedir(base, metodo, ruta, { token, cuerpo, cabeceras } = {}) {
  const res = await fetch(base + ruta, {
    method: metodo,
    headers: {
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...cabeceras
    },
    body: cuerpo && JSON.stringify(cuerpo)
  });
  const texto = await res.text();
  let datos;
  try { datos = JSON.parse(texto); } catch { datos = texto; }
  return { estado: res.status, datos, texto, cabeceras: res.headers };
}

async function ingresar(base, quien) {
  const [email, password] = CLAVES[quien];
  const r = await pedir(base, 'POST', '/api/auth/login', { cuerpo: { email, password } });
  if (r.estado !== 200) throw new Error(`Login de ${quien}: HTTP ${r.estado}`);
  return r.datos.token;
}

// Usa Microsoft Edge. Para usar Google Chrome: NAVEGADOR=chrome
async function abrirNavegador() {
  const navegador = await chromium.launch({ channel: process.env.NAVEGADOR || 'msedge' });
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 900 } });
  const alertas = [];
  const errores = [];
  pagina.on('dialog', d => { alertas.push(d.message()); d.dismiss(); });
  pagina.on('pageerror', e => errores.push(e.message));
  pagina.on('console', m => {
    if (/Content Security Policy|integrity/i.test(m.text())) errores.push(m.text());
  });
  return { navegador, pagina, alertas, errores };
}

async function ingresarEnPanel(pagina, base, quien) {
  const [email, password] = CLAVES[quien];
  await pagina.goto(`${base}/admin.html`);
  await pagina.fill('#login-email', email);
  await pagina.fill('#login-password', password);
  await pagina.getByRole('button', { name: 'Ingresar' }).click();
  await pagina.locator('#panel-agente').waitFor({ state: 'visible' });
  await pagina.locator('#depa-edificio option').first().waitFor({ state: 'attached' });
}

module.exports = { iniciar, pedir, ingresar, abrirNavegador, ingresarEnPanel };
