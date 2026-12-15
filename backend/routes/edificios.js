const express = require('express');
const db = require('../db/connection');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Público: lista de edificios con su ubicación geográfica (lat/lng)
router.get('/', (req, res) => {
  try {
    const edificios = db.prepare('SELECT * FROM edificios').all();
    res.json(edificios);
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// Público: detalle de un edificio + sus departamentos
router.get('/:id', (req, res) => {
  try {
    const edificio = db.prepare('SELECT * FROM edificios WHERE id = ?').get(req.params.id);
    if (!edificio) return res.status(404).json({ error: 'Edificio no encontrado' });

    const departamentos = db
      .prepare('SELECT * FROM departamentos WHERE edificio_id = ?')
      .all(req.params.id);

    res.json({ ...edificio, departamentos });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// Requiere estar logueado (como agente) para publicar un nuevo edificio
router.post('/', requireAuth, (req, res) => {
  const { nombre, direccion, lat, lng } = req.body;
  try {
    const info = db
      .prepare('INSERT INTO edificios (nombre, direccion, lat, lng, agente_id) VALUES (?, ?, ?, ?, ?)')
      .run(nombre, direccion, lat, lng, req.usuario.id);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

module.exports = router;
