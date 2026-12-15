// Verifica specs/01-funcional.md
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { iniciar, pedir, ingresar, abrirNavegador, ingresarEnPanel } = require('./arnes');

const NUEVO = {
  edificio_id: 2, piso: 4, numero: 'F-05', area_m2: 80.5, habitaciones: 2, banos: 1,
  precio: 140000, descripcion: 'Departamento de la prueba F-05'
};

describe('Especificación funcional', () => {
  let servidor, base;
  before(async () => { servidor = await iniciar(); base = servidor.base; });
  after(() => servidor?.detener());

  test('F-01 los edificios incluyen su ubicación geográfica', async () => {
    const { estado, datos } = await pedir(base, 'GET', '/api/edificios');
    assert.equal(estado, 200);
    assert.ok(datos.length >= 3);
    for (const e of datos) {
      assert.ok(e.nombre && e.direccion);
      assert.ok(Math.abs(e.lat) <= 90 && Math.abs(e.lng) <= 180);
    }
  });

  test('F-02 cada edificio contiene solo sus departamentos, con todos los datos', async () => {
    const { datos: edificios } = await pedir(base, 'GET', '/api/edificios');
    for (const { id } of edificios) {
      const { datos } = await pedir(base, 'GET', `/api/edificios/${id}`);
      for (const d of datos.departamentos) {
        assert.equal(d.edificio_id, id);
        for (const campo of ['piso', 'numero', 'area_m2', 'habitaciones', 'banos', 'precio', 'estado', 'descripcion']) {
          assert.ok(d[campo] != null, `falta ${campo}`);
        }
      }
    }
    const { datos: primero } = await pedir(base, 'GET', '/api/edificios/1');
    assert.ok(primero.departamentos.some(d => d.numero === '301'));
    assert.equal((await pedir(base, 'GET', '/api/edificios/999999')).estado, 404);
  });

  test('F-03 la búsqueda filtra por edificio y por texto', async () => {
    const porEdificio = await pedir(base, 'GET', '/api/departamentos?edificio_id=3');
    assert.ok(porEdificio.datos.length >= 1 && porEdificio.datos.every(d => d.edificio_id === 3));
    const porTexto = await pedir(base, 'GET', '/api/departamentos?buscar=Huallaga');
    assert.ok(porTexto.datos.length >= 1 && porTexto.datos.every(d => d.descripcion.includes('Huallaga')));
  });

  test('F-04 un agente se registra por la API e inicia sesión', async () => {
    const cuenta = { nombre: 'Prueba', email: `prueba-${Date.now()}@ejemplo.pe`, password: 'clave-de-prueba' };
    assert.equal((await pedir(base, 'POST', '/api/auth/registro', { cuerpo: cuenta })).estado, 201);
    const login = await pedir(base, 'POST', '/api/auth/login', { cuerpo: cuenta });
    assert.equal(login.estado, 200);
    assert.ok(login.datos.token);
    const malo = await pedir(base, 'POST', '/api/auth/login', { cuerpo: { ...cuenta, password: 'otra' } });
    assert.equal(malo.estado, 401);
  });

  test('F-05 publicar exige sesión y agrega el departamento al edificio', async () => {
    const contar = async () => (await pedir(base, 'GET', '/api/departamentos')).datos.length;
    const antes = await contar();
    assert.equal((await pedir(base, 'POST', '/api/departamentos', { cuerpo: NUEVO })).estado, 401);
    assert.equal(await contar(), antes);

    const token = await ingresar(base, 'rosa');
    const alta = await pedir(base, 'POST', '/api/departamentos', { token, cuerpo: NUEVO });
    assert.equal(alta.estado, 201);
    const { datos } = await pedir(base, 'GET', '/api/edificios/2');
    const creado = datos.departamentos.find(d => d.id === alta.datos.id);
    assert.equal(creado.estado, 'disponible');
    assert.equal(creado.precio, NUEVO.precio);
  });

  test('F-09 el dueño cambia el estado de venta sin alterar los demás datos', async () => {
    const ruta = '/api/departamentos/4'; // es de Jhon
    const original = (await pedir(base, 'GET', ruta)).datos;
    const jhon = await ingresar(base, 'jhon');
    for (const estado of ['reservado', 'vendido', 'disponible']) {
      assert.equal((await pedir(base, 'PUT', ruta, { token: jhon, cuerpo: { ...original, estado } })).estado, 200);
      assert.deepEqual((await pedir(base, 'GET', ruta)).datos, { ...original, estado });
    }
    for (const estado of ['regalado', 'VENDIDO', '', null, undefined, ['vendido']]) {
      const r = await pedir(base, 'PUT', ruta, { token: jhon, cuerpo: { ...original, estado } });
      assert.equal(r.estado, 400, `aceptó el estado ${JSON.stringify(estado)}`);
    }
    const intento = { ...original, estado: 'vendido' };
    assert.equal((await pedir(base, 'PUT', ruta, { cuerpo: intento })).estado, 401);
    const rosa = await ingresar(base, 'rosa');
    assert.equal((await pedir(base, 'PUT', ruta, { token: rosa, cuerpo: intento })).estado, 403);
    assert.deepEqual((await pedir(base, 'GET', ruta)).datos, original);
  });
});

describe('Especificación funcional en el navegador', () => {
  let servidor, base, nav, pagina;
  before(async () => {
    servidor = await iniciar();
    base = servidor.base;
    nav = await abrirNavegador();
    pagina = nav.pagina;
  });
  after(async () => { await nav?.navegador.close(); await servidor?.detener(); });

  test('F-06 el mapa muestra un marcador por edificio', async () => {
    const { datos: edificios } = await pedir(base, 'GET', '/api/edificios');
    await pagina.goto(base, { waitUntil: 'networkidle' });
    const marcadores = await pagina.locator('img.leaflet-marker-icon').evaluateAll(i => i.filter(x => x.naturalWidth > 0).length);
    assert.equal(marcadores, edificios.length);
    const mapa = await pagina.locator('img.leaflet-tile').evaluateAll(i => i.filter(x => x.naturalWidth > 0).length);
    assert.ok(mapa > 0, 'no cargó ninguna imagen del mapa (requiere internet)');
  });

  test('F-07 al elegir un edificio se ven los datos de sus departamentos', async () => {
    await pagina.goto(base);
    await pagina.locator('.edif-item', { hasText: 'Residencial Amazonas' }).click();
    const ficha = pagina.locator('.depa-card', { hasText: 'Dpto. 301' });
    await ficha.waitFor();
    const texto = await ficha.innerText();
    for (const dato of ['185', 'Piso 3', '78.5 m²', '2 hab', '2 baño']) assert.ok(texto.includes(dato), `falta "${dato}"`);
    assert.match(await ficha.locator('.estado').innerText(), /^(disponible|reservado|vendido)$/);
  });

  test('F-08 el agente publica un departamento desde el panel', async () => {
    await ingresarEnPanel(pagina, base, 'rosa');
    await pagina.selectOption('#depa-edificio', { label: 'Torres del Huallaga' });
    const campos = { piso: '6', numero: 'F-08', area: '70', hab: '2', banos: '1', precio: '150000', desc: 'Prueba F-08' };
    for (const [campo, valor] of Object.entries(campos)) await pagina.fill(`#depa-${campo}`, valor);
    await pagina.getByRole('button', { name: 'Publicar' }).click();
    await pagina.getByText(/Departamento publicado/).waitFor();
    const { datos } = await pedir(base, 'GET', '/api/edificios/2');
    assert.ok(datos.departamentos.some(d => d.numero === 'F-08'));
    assert.deepEqual(nav.errores, []);
  });

  test('F-10 el agente cambia el estado desde el panel y el visitante lo ve', async () => {
    await ingresarEnPanel(pagina, base, 'rosa');
    const filas = pagina.locator('.fila-estado');
    await filas.first().waitFor();
    const { datos: todos } = await pedir(base, 'GET', '/api/departamentos');
    assert.equal(await filas.count(), todos.filter(d => d.agente_id === 1).length);
    assert.equal(await filas.filter({ hasText: 'Edificio Monte Verde' }).count(), 0, 'muestra departamentos de Jhon');

    const select = pagina.getByLabel('Residencial Amazonas · Dpto. 301');
    const antes = (await pedir(base, 'GET', '/api/departamentos/1')).datos;
    for (const estado of ['reservado', 'vendido']) {
      await select.selectOption(estado);
      await pagina.getByText(`Dpto. 301: ahora está ${estado}`).waitFor();
      assert.deepEqual((await pedir(base, 'GET', '/api/departamentos/1')).datos, { ...antes, estado });
    }

    // Sesión inválida: la API rechaza el cambio y el panel no lo aparenta.
    await pagina.evaluate(() => localStorage.setItem('depas_token', 'invalido'));
    await select.selectOption('disponible');
    await pagina.getByText('No se pudo cambiar el estado: Token inválido').waitFor();
    assert.equal(await select.inputValue(), 'vendido');

    await pagina.goto(base);
    await pagina.locator('.edif-item', { hasText: 'Residencial Amazonas' }).click();
    const ficha = pagina.locator('.depa-card', { hasText: 'Dpto. 301' });
    assert.equal(await ficha.locator('.estado').innerText(), 'vendido');
    assert.deepEqual(nav.errores, []);
  });
});
