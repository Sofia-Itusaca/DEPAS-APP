// Utilidades comunes del arnés. Las pruebas están en los archivos *.test.js.
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');

const BACKEND = path.join(__dirname, '..', 'backend');

const CLAVES = {
  rosa: ['rosa@inmoselva.pe', 'rosa2024'],
  jhon: ['jhon@inmoselva.pe', 'jhon2024'],
  admin: ['admin@inmoselva.pe', 'AdminSelva#2024']
};

const responde = async base => (await fetch(`${base}/api/edificios`).catch(() => null))?.ok;

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const s = net.createServer().once('error', reject);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

// Inicia una copia de la aplicación con un puerto libre y una base temporal recién
// creada, así que nunca toca backend/db/depas.db.
// Con BASE_URL prueba en cambio un servidor ya iniciado (por ejemplo, la V1).
async function iniciar(variables = {}) {
  if (process.env.BASE_URL) {
    const base = process.env.BASE_URL;
    if (!await responde(base)) throw new Error(`No hay respuesta en ${base}. Inicia la aplicación primero.`);
    return { base, detener: async () => {} };
  }
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'depas-arnes-'));
  const puerto = await puertoLibre();
  const base = `http://localhost:${puerto}`;
  const opciones = {
    cwd: BACKEND,
    env: {
      ...process.env,
      PORT: String(puerto),
      DB_PATH: path.join(carpeta, 'depas.db'),
      JWT_SECRET: 'secreto-exclusivo-del-arnes',
      FRONTEND_ORIGIN: base,
      HTTPS: 'false',
      TRUST_PROXY: '0',
      ...variables
    }
  };
  execFileSync(process.execPath, ['db/init.js'], opciones);
  const proceso = spawn(process.execPath, ['server.js'], opciones);
  let registro = '';
  for (const flujo of [proceso.stdout, proceso.stderr]) flujo.on('data', d => { registro += d; });
  const detener = async () => {
    if (proceso.exitCode === null) {
      const fin = new Promise(r => proceso.once('exit', r));
      proceso.kill();
      await fin;
    }
    fs.rmSync(carpeta, { recursive: true, force: true, maxRetries: 5 });
  };
  for (let i = 0; i < 100; i++) {
    if (await responde(base)) return { base, detener, rutaDb: opciones.env.DB_PATH };
    if (proceso.exitCode !== null) break;
    await new Promise(r => setTimeout(r, 100));
  }
  await detener();
  throw new Error(`La aplicación no arrancó:\n${registro}`);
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

module.exports = { BACKEND, iniciar, pedir, ingresar, abrirNavegador, ingresarEnPanel };
