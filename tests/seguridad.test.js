// Verifica specs/02-seguridad.md
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const path = require('node:path');
const { BACKEND, iniciar, pedir, ingresar, abrirNavegador, ingresarEnPanel } = require('./arnes');

const delBackend = createRequire(path.join(BACKEND, 'package.json'));
const XSS = '<img src=x onerror="alert(document.cookie)">';

describe('Especificación de seguridad', () => {
  let servidor, base, rosa, jhon, admin;
  before(async () => {
    servidor = await iniciar();
    base = servidor.base;
    rosa = await ingresar(base, 'rosa');
    jhon = await ingresar(base, 'jhon');
    admin = await ingresar(base, 'admin');
  });
  after(() => servidor?.detener());

  test('S-01 la inyección SQL se trata como texto', async () => {
    const login = await pedir(base, 'POST', '/api/auth/login', {
      cuerpo: { email: "admin@inmoselva.pe' --", password: 'loquesea' }
    });
    assert.equal(login.estado, 401);
    const union = "' UNION SELECT id,0,0,0,email,0,0,0,0,password,nombre FROM usuarios--";
    const busqueda = await pedir(base, 'GET', `/api/departamentos?buscar=${encodeURIComponent(union)}`);
    assert.equal(busqueda.estado, 200);
    assert.deepEqual(busqueda.datos, []);
  });

  test('S-02 solo el dueño o el administrador editan y borran', async () => {
    const ruta = '/api/departamentos/4'; // es de Jhon
    const original = (await pedir(base, 'GET', ruta)).datos;
    const cambio = { ...original, precio: 1 };
    assert.equal((await pedir(base, 'PUT', ruta, { cuerpo: cambio })).estado, 401);
    assert.equal((await pedir(base, 'PUT', ruta, { token: rosa, cuerpo: cambio })).estado, 403);
    assert.equal((await pedir(base, 'DELETE', ruta)).estado, 401);
    assert.equal((await pedir(base, 'DELETE', ruta, { token: rosa })).estado, 403);
    assert.deepEqual((await pedir(base, 'GET', ruta)).datos, original);

    assert.equal((await pedir(base, 'PUT', ruta, { token: admin, cuerpo: { ...original, precio: 151000 } })).estado, 200);
    assert.equal((await pedir(base, 'DELETE', ruta, { token: jhon })).estado, 200);
    assert.equal((await pedir(base, 'GET', ruta)).estado, 404);
  });

  test('S-03 los perfiles son privados y la contraseña nunca se expone', async () => {
    assert.equal((await pedir(base, 'GET', '/api/usuarios/3')).estado, 401);
    assert.equal((await pedir(base, 'GET', '/api/usuarios/3', { token: rosa })).estado, 403);
    for (const token of [rosa, admin]) {
      const perfil = await pedir(base, 'GET', '/api/usuarios/1', { token });
      assert.equal(perfil.estado, 200);
      assert.ok(!('password' in perfil.datos));
    }
    const falso = delBackend('jsonwebtoken').sign({ id: 3, rol: 'admin' }, 'secreto123');
    assert.equal((await pedir(base, 'GET', '/api/usuarios/3', { token: falso })).estado, 401);

    const Database = delBackend('better-sqlite3');
    const db = new Database(servidor.rutaDb, { readonly: true });
    const claves = db.prepare('SELECT password FROM usuarios').pluck().all();
    db.close();
    assert.ok(claves.every(c => /^\$2[aby]\$\d\d\$.{53}$/.test(c)));
  });

  test('S-05 cabeceras seguras, CORS restringido y errores sin detalles', async () => {
    const ajeno = await pedir(base, 'GET', '/api/edificios', { cabeceras: { Origin: 'https://sitio-malicioso.ejemplo' } });
    assert.equal(ajeno.cabeceras.get('access-control-allow-origin'), null);
    const propio = await pedir(base, 'GET', '/api/edificios', { cabeceras: { Origin: base } });
    assert.equal(propio.cabeceras.get('access-control-allow-origin'), base);
    assert.equal(propio.cabeceras.get('x-powered-by'), null);
    assert.equal(propio.cabeceras.get('x-content-type-options'), 'nosniff');
    assert.ok(propio.cabeceras.get('x-frame-options'));
    assert.ok(propio.cabeceras.get('content-security-policy'));

    // Faltan datos obligatorios: provoca un error real de la base de datos.
    const error = await pedir(base, 'POST', '/api/departamentos', { token: rosa, cuerpo: { piso: 1 } });
    assert.equal(error.estado, 500);
    assert.deepEqual(Object.keys(error.datos), ['error']);
    assert.doesNotMatch(error.texto, /sqlite|constraint|node_modules|\.js/i);
  });
});

describe('Especificación de seguridad: login', () => {
  let servidor;
  before(async () => { servidor = await iniciar(); });
  after(() => servidor?.detener());

  test('S-06 el login se bloquea tras 5 intentos, aunque se falsee la IP', async () => {
    const codigos = [];
    for (let i = 1; i <= 7; i++) {
      const r = await pedir(servidor.base, 'POST', '/api/auth/login', {
        cuerpo: { email: 'rosa@inmoselva.pe', password: `intento${i}` },
        cabeceras: { 'X-Forwarded-For': `203.0.113.${i}` }
      });
      codigos.push(r.estado);
    }
    assert.deepEqual(codigos, [401, 401, 401, 401, 401, 429, 429]);
  });
});

describe('Especificación de seguridad en el navegador', () => {
  let servidor, base, nav, pagina;
  before(async () => {
    servidor = await iniciar();
    base = servidor.base;
    nav = await abrirNavegador();
    pagina = nav.pagina;
  });
  after(async () => { await nav?.navegador.close(); await servidor?.detener(); });

  test('S-04 el HTML inyectado se muestra como texto y no se ejecuta', async () => {
    const token = await ingresar(base, 'rosa');
    const edificio = await pedir(base, 'POST', '/api/edificios', {
      token, cuerpo: { nombre: XSS, direccion: XSS, lat: -9.295, lng: -75.997 }
    });
    await pedir(base, 'POST', '/api/departamentos', {
      token,
      cuerpo: { edificio_id: edificio.datos.id, piso: 1, numero: XSS, area_m2: 50, habitaciones: 1, banos: 1, precio: 1, descripcion: XSS }
    });

    await pagina.goto(base, { waitUntil: 'networkidle' });
    await pagina.locator('.edif-item').last().click(); // el recién creado
    await pagina.locator('.depa-card').first().waitFor();
    await pagina.waitForTimeout(500);
    assert.deepEqual(nav.alertas, [], 'el navegador ejecutó el código inyectado');
    assert.equal(await pagina.locator('.depa-card p').first().textContent(), XSS);
    assert.equal(await pagina.locator('#panel img').count(), 0);

    await ingresarEnPanel(pagina, base, 'rosa');
    await pagina.locator('.fila-estado', { hasText: 'onerror' }).waitFor();
    assert.equal(await pagina.locator('#panel-agente img').count(), 0);
    await pagina.waitForTimeout(500);
    assert.deepEqual(nav.alertas, []);
  });

  test('S-07 la CSP bloquea código en línea sin romper la interfaz', async () => {
    const csp = (await pedir(base, 'GET', '/')).cabeceras.get('content-security-policy');
    assert.ok(csp, 'no hay Content-Security-Policy');
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|upgrade-insecure-requests/);
    assert.match(csp, /script-src-attr 'none'/);

    nav.errores.length = 0;
    await pagina.goto(base, { waitUntil: 'networkidle' });
    assert.ok(await pagina.locator('img.leaflet-marker-icon').count() >= 3);
    assert.deepEqual(nav.errores, []);

    // Se inyecta HTML saltándose escapeHtml: la CSP es la segunda barrera.
    await pagina.evaluate(html => { document.querySelector('#panel').insertAdjacentHTML('beforeend', html); }, XSS);
    await pagina.waitForTimeout(500);
    assert.deepEqual(nav.alertas, []);
    assert.ok(nav.errores.some(e => /Content Security Policy/.test(e)));

    const https = await iniciar({ HTTPS: 'true' });
    try {
      const { cabeceras } = await pedir(https.base, 'GET', '/');
      assert.match(cabeceras.get('content-security-policy'), /upgrade-insecure-requests/);
      assert.ok(cabeceras.get('strict-transport-security'));
      assert.equal((await pedir(base, 'GET', '/')).cabeceras.get('strict-transport-security'), null);
    } finally {
      await https.detener();
    }
  });
});
