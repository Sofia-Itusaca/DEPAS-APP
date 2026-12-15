const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../db/connection');

const router = express.Router();

// CORRECCIÓN: el secreto ya no está en el código fuente, viene de variables de
// entorno (ver backend/.env.example).
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('Falta JWT_SECRET en las variables de entorno (ver backend/.env.example)');
}

function sinPassword(usuario) {
  const { password, ...resto } = usuario;
  return resto;
}

// CORRECCIÓN: consulta parametrizada -> ya no es posible inyectar SQL aquí.
router.post('/login', (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Correo y contraseña son obligatorios' });
  }

  try {
    const user = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);

    // CORRECCIÓN: las contraseñas se comparan con bcrypt (hash + salt), nunca
    // en texto plano, con el mismo mensaje de error para "no existe" y
    // "contraseña incorrecta".
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, rol: user.rol }, JWT_SECRET, {
      expiresIn: '2h'
    });

    // CORRECCIÓN: nunca se devuelve el campo password.
    res.json({ token, usuario: sinPassword(user) });
  } catch (err) {
    next(err); // el manejador global decide qué mostrarle al cliente (ver server.js)
  }
});

router.post('/registro', (req, res, next) => {
  const { nombre, email, password } = req.body;
  if (!nombre || !email || !password) {
    return res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorios' });
  }

  try {
    const hash = bcrypt.hashSync(password, 10);
    const info = db
      .prepare('INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)')
      .run(nombre, email, hash, 'agente');
    res.status(201).json({ id: info.lastInsertRowid, nombre, email });
  } catch (err) {
    next(err);
  }
});

module.exports = { router, JWT_SECRET, sinPassword };
