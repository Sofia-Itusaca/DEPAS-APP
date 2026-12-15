const express = require('express');
const db = require('../db/connection');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// CORRECCIÓN (Exposición de datos sensibles / Broken Access Control):
// - ahora requiere sesión válida (requireAuth).
// - solo el propio usuario o un admin pueden consultar el perfil.
// - el campo password nunca se incluye en la respuesta.
router.get('/:id', requireAuth, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.usuario.id !== id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para ver este perfil' });
    }

    const user = db.prepare('SELECT id, nombre, email, rol FROM usuarios WHERE id = ?').get(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
