const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db/connection');

const router = express.Router();

// VULNERABILIDAD: secreto JWT embebido en el código fuente (hardcoded secret).
const JWT_SECRET = 'secreto123';

// VULNERABILIDAD: login construido por concatenación de strings -> SQL Injection.
// Permite además bypass de autenticación (ej: email = admin@inmoselva.pe' --)
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  const query = `SELECT * FROM usuarios WHERE email = '${email}' AND password = '${password}'`;

  try {
    const user = db.prepare(query).get();

    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, rol: user.rol }, JWT_SECRET, {
      expiresIn: '7d'
    });

    // VULNERABILIDAD: se devuelve el objeto usuario completo, incluida la contraseña.
    res.json({ token, usuario: user });
  } catch (err) {
    // VULNERABILIDAD: se expone el stack trace y el mensaje interno del error.
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

router.post('/registro', (req, res) => {
  const { nombre, email, password } = req.body;
  try {
    const info = db
      .prepare('INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)')
      .run(nombre, email, password, 'agente');
    res.status(201).json({ id: info.lastInsertRowid, nombre, email });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

module.exports = { router, JWT_SECRET };
