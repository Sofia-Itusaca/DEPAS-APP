const express = require('express');
const db = require('../db/connection');

const router = express.Router();

// VULNERABILIDAD (Exposición de datos sensibles): cualquiera puede pedir el
// perfil de cualquier usuario por id, sin loguearse, y se devuelve la
// contraseña en texto plano junto con el resto de campos.
router.get('/:id', (req, res) => {
  try {
    const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

module.exports = router;
