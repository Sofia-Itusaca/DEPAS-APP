// Comprueba que cada especificación tenga una prueba, y cada prueba su especificación.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function identificadores(carpeta, filtro, patron) {
  const ids = fs.readdirSync(carpeta).filter(f => filtro.test(f))
    .flatMap(f => [...fs.readFileSync(path.join(carpeta, f), 'utf8').matchAll(patron)].map(m => m[1]));
  return [...new Set(ids)].sort();
}

test('todas las especificaciones tienen prueba', () => {
  const specs = identificadores(path.join(__dirname, '..', 'specs'), /\.md$/, /^### ([FS]-\d+)/gm);
  const pruebas = identificadores(__dirname, /\.test\.js$/, /test\('([FS]-\d+)/g);
  assert.ok(specs.length > 0);
  assert.deepEqual(pruebas, specs);
});
