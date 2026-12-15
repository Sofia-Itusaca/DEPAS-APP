// Evidencia del XSS almacenado en un navegador real.
// Uso, con la aplicación iniciada:  npm run xss -- <etiqueta>     (por ejemplo: v1)
// Variables opcionales: BASE_URL, OUT (carpeta de salida), NAVEGADOR
//
// Publica un departamento con el mismo payload del reporte, abre su edificio como lo
// haría cualquier visitante y registra si el navegador ejecutó el código.
const fs = require('node:fs');
const path = require('node:path');
const { iniciar, pedir, ingresar, abrirNavegador } = require('./arnes');

const PAYLOAD = '<img src=x onerror="alert(document.cookie)">';
const etiqueta = process.argv[2] || 'prueba';

(async () => {
  const { base, detener } = await iniciar();
  const marca = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
  const salida = path.resolve(process.env.OUT || path.join(__dirname, '..', 'pentest', 'ejecuciones', `${etiqueta}-xss-${marca}`));
  const token = await ingresar(base, 'rosa');
  const alta = await pedir(base, 'POST', '/api/departamentos', {
    token,
    cuerpo: { edificio_id: 1, piso: 9, numero: '901', area_m2: 60, habitaciones: 1, banos: 1, precio: 99000, descripcion: PAYLOAD }
  });
  const { navegador, pagina, alertas } = await abrirNavegador();
  try {
    await pagina.context().addCookies([{ name: 'cookie_de_prueba', value: 'visible_para_el_atacante', url: base }]);
    await pagina.goto(base, { waitUntil: 'networkidle' });
    await pagina.locator('.edif-item', { hasText: 'Residencial Amazonas' }).click();
    const ficha = pagina.locator('.depa-card', { hasText: 'Dpto. 901' }).last();
    await ficha.waitFor();
    await pagina.waitForTimeout(1000);
    const html = await ficha.locator('p').innerHTML();
    const inyectadas = await ficha.locator('img').count();
    await ficha.scrollIntoViewIfNeeded();
    const vulnerable = alertas.length > 0;

    fs.mkdirSync(salida, { recursive: true });
    await pagina.screenshot({ path: path.join(salida, 'pagina.png') });
    await ficha.screenshot({ path: path.join(salida, 'ficha.png') });
    const informe = [
      `=== XSS almacenado en el navegador (${etiqueta}) ===`,
      `Fecha: ${new Date().toISOString()}`,
      `Servidor: ${base}`,
      `Navegador: ${process.env.NAVEGADOR || 'msedge'} ${navegador.version()}`,
      `Descripción publicada: ${PAYLOAD}`,
      `Respuesta de la API al publicar: HTTP ${alta.estado} ${alta.texto}`,
      '',
      `HTML resultante en la página: ${html}`,
      `Elementos <img> inyectados en la ficha: ${inyectadas}`,
      `Ventanas alert() abiertas: ${alertas.length}`,
      ...alertas.map(a => `  Contenido del alert: ${JSON.stringify(a)}`),
      '',
      `RESULTADO: ${vulnerable ? 'VULNERABLE, el navegador ejecutó el código inyectado' : 'PROTEGIDO, el código inyectado no se ejecutó'}`,
      ''
    ].join('\n');
    fs.writeFileSync(path.join(salida, 'resultado.txt'), informe);
    console.log(informe + `Guardado en ${salida}`);
  } finally {
    await navegador.close();
    await detener();
  }
})().catch(e => { console.error(e.message); process.exit(1); });
