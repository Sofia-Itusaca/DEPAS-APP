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

// true solo cuando los usuarios entran por HTTPS. Con HTTP debe quedar en false:
// si no, el navegador pediría los recursos por HTTPS y la página no cargaría.
const HTTPS = process.env.HTTPS === 'true';

// Número de proxies inversos delante de la app. Con 0 (por defecto) se ignora
// X-Forwarded-For, para que nadie pueda falsear su IP y evadir el límite de login.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

app.use(express.json());

// CORRECCIÓN (Security Misconfiguration): cabeceras de seguridad con Helmet
// (X-Content-Type-Options, X-Frame-Options, quita X-Powered-By, etc.)
//
// La CSP autoriza solo los recursos externos que usa el frontend. No permite
// scripts ni estilos en línea, así que un XSS inyectado tampoco se ejecutaría.
const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", `${LEAFLET}leaflet.min.js`],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'", `${LEAFLET}leaflet.min.css`, 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', `${LEAFLET}images/`, 'https://*.tile.openstreetmap.org'],
      connectSrc: ["'self'"],
      ...(HTTPS ? { upgradeInsecureRequests: [] } : {})
    }
  },
  strictTransportSecurity: HTTPS,
  // OpenStreetMap exige la cabecera Referer para servir el mapa; se envía solo
  // el origen, nunca la ruta completa.
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));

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
