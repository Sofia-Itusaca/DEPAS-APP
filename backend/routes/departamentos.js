const express = require('express');
const db = require('../db/connection');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Público: lista / búsqueda de departamentos.
// VULNERABILIDAD: el parámetro "buscar" se concatena directo al SQL -> SQL Injection.
router.get('/', (req, res) => {
  const { buscar, edificio_id } = req.query;
  try {
    let query = 'SELECT * FROM departamentos WHERE 1=1';
    if (edificio_id) query += ` AND edificio_id = ${edificio_id}`;
    if (buscar) query += ` AND descripcion LIKE '%${buscar}%'`;

    const rows = db.prepare(query).all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

router.get('/:id', (req, res) => {
  try {
    const depa = db.prepare('SELECT * FROM departamentos WHERE id = ?').get(req.params.id);
    if (!depa) return res.status(404).json({ error: 'Departamento no encontrado' });
    res.json(depa);
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

router.post('/', requireAuth, (req, res) => {
  const { edificio_id, piso, numero, area_m2, habitaciones, banos, precio, descripcion } = req.body;
  try {
    const info = db
      .prepare(
        `INSERT INTO departamentos
          (edificio_id, agente_id, piso, numero, area_m2, habitaciones, banos, precio, estado, descripcion)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'disponible', ?)`
      )
      .run(edificio_id, req.usuario.id, piso, numero, area_m2, habitaciones, banos, precio, descripcion);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// VULNERABILIDAD (Broken Access Control / IDOR): cualquier agente autenticado
// puede editar el departamento de OTRO agente, porque nunca se compara
// req.usuario.id con el agente_id dueño del recurso.
router.put('/:id', requireAuth, (req, res) => {
  const { piso, numero, area_m2, habitaciones, banos, precio, estado, descripcion } = req.body;
  try {
    db.prepare(
      `UPDATE departamentos SET piso=?, numero=?, area_m2=?, habitaciones=?, banos=?, precio=?, estado=?, descripcion=?
       WHERE id = ?`
    ).run(piso, numero, area_m2, habitaciones, banos, precio, estado, descripcion, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// VULNERABILIDAD (Broken Access Control): a esta ruta le falta el middleware
// requireAuth por completo -> cualquier persona, sin iniciar sesión, puede
// borrar cualquier departamento.
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM departamentos WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

module.exports = router;
