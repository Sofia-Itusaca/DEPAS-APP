const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../routes/auth');

// VULNERABILIDAD: solo valida que el token sea válido para ALGÚN usuario logueado.
// No existe ninguna verificación de que ese usuario sea el dueño del recurso que
// intenta modificar -> esto habilita IDOR / control de acceso roto en las rutas
// que usan este middleware.
function requireAuth(req, res, next) {
  const header = req.headers['authorization'] || '';
  const token = header.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'Falta token de autenticación' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.usuario = payload;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token inválido' });
  }
}

module.exports = requireAuth;
