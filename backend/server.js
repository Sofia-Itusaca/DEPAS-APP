const express = require('express');
const cors = require('cors');
const path = require('path');

const { router: authRouter } = require('./routes/auth');
const edificiosRouter = require('./routes/edificios');
const departamentosRouter = require('./routes/departamentos');
const usuariosRouter = require('./routes/usuarios');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// VULNERABILIDAD (Security Misconfiguration): CORS abierto a cualquier origen.
app.use(cors());

// Nota: no hay rate-limit en /api/auth/login (fuerza bruta posible) ni cabeceras
// de seguridad tipo Helmet (X-Frame-Options, CSP, etc.) en esta versión.

app.use('/api/auth', authRouter);
app.use('/api/edificios', edificiosRouter);
app.use('/api/departamentos', departamentosRouter);
app.use('/api/usuarios', usuariosRouter);

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, () => {
  console.log(`API (V1 - vulnerable) escuchando en http://localhost:${PORT}`);
});
