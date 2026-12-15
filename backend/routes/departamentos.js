const express = require('express');
const db = require('../db/connection');
const requireAuth = require('../middleware/auth');

const router = express.Router();

const ESTADOS = ['disponible', 'reservado', 'vendido'];

// Trae el departamento o responde 404; se reutiliza en PUT/DELETE para poder
// comparar el dueño antes de modificar nada.
function obtenerODevolver404(id, res) {
  const depa = db.prepare('SELECT * FROM departamentos WHERE id = ?').get(id);
  if (!depa) {
    res.status(404).json({ error: 'Departamento no encontrado' });
    return null;
  }
  return depa;
}

// Público: lista / búsqueda de departamentos.
// CORRECCIÓN: consulta 100% parametrizada -> ya no es posible inyectar SQL
// desde "buscar" ni desde "edificio_id".
router.get('/', (req, res, next) => {
  const { buscar, edificio_id } = req.query;
  try {
    let query = 'SELECT * FROM departamentos WHERE 1=1';
    const params = [];

    if (edificio_id) {
      query += ' AND edificio_id = ?';
      params.push(edificio_id);
    }
    if (buscar) {
      query += ' AND descripcion LIKE ?';
      params.push(`%${buscar}%`);
    }

    const rows = db.prepare(query).all(...params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const depa = obtenerODevolver404(req.params.id, res);
    if (depa) res.json(depa);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, (req, res, next) => {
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
    next(err);
  }
});

// CORRECCIÓN (Broken Access Control / IDOR): además de exigir sesión, se
// verifica que el usuario autenticado sea el dueño del departamento (o admin)
// antes de permitir la edición.
router.put('/:id', requireAuth, (req, res, next) => {
  try {
    const depa = obtenerODevolver404(req.params.id, res);
    if (!depa) return;

    if (depa.agente_id !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para editar este departamento' });
    }

    const { piso, numero, area_m2, habitaciones, banos, precio, estado, descripcion } = req.body;
    if (!ESTADOS.includes(estado)) {
      return res.status(400).json({ error: `El estado debe ser uno de: ${ESTADOS.join(', ')}` });
    }
    db.prepare(
      `UPDATE departamentos SET piso=?, numero=?, area_m2=?, habitaciones=?, banos=?, precio=?, estado=?, descripcion=?
       WHERE id = ?`
    ).run(piso, numero, area_m2, habitaciones, banos, precio, estado, descripcion, req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// CORRECCIÓN (Broken Access Control): ahora exige sesión (requireAuth) Y
// verifica propiedad del recurso, igual que en PUT.
router.delete('/:id', requireAuth, (req, res, next) => {
  try {
    const depa = obtenerODevolver404(req.params.id, res);
    if (!depa) return;

    if (depa.agente_id !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para eliminar este departamento' });
    }

    db.prepare('DELETE FROM departamentos WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
