require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { router: authRouter } = require('./routes/auth');
const edificiosRouter = require('./routes/edificios');
const departamentosRouter = require('./routes/departamentos');
const usuariosRouter = require('./routes/usuarios');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// CORRECCIÓN (Security Misconfiguration): cabeceras de seguridad con Helmet
// (X-Content-Type-Options, X-Frame-Options, quita X-Powered-By, etc.)
app.use(helmet());

// CORRECCIÓN: CORS restringido a los orígenes permitidos por configuración,
// en vez de aceptar cualquier origen.
const origenesPermitidos = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000').split(',');
app.use(cors({ origin: origenesPermitidos }));

// CORRECCIÓN (Broken Authentication): límite de intentos en el login para
// dificultar ataques de fuerza bruta / credential stuffing.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: 5,
  message: { error: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en unos minutos.' },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/auth/login', loginLimiter);

app.use('/api/auth', authRouter);
app.use('/api/edificios', edificiosRouter);
app.use('/api/departamentos', departamentosRouter);
app.use('/api/usuarios', usuariosRouter);

app.use(express.static(path.join(__dirname, '..', 'frontend')));

// CORRECCIÓN (Security Misconfiguration): manejador de errores centralizado.
// El mensaje interno y el stack trace solo se escriben en el log del
// servidor; al cliente se le devuelve siempre un mensaje genérico.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error interno. Intenta de nuevo más tarde.' });
});

app.listen(PORT, () => {
  console.log(`API (V2 - corregida) escuchando en http://localhost:${PORT}`);
});
