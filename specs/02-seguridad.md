# Especificación de seguridad

`S-01` a `S-06` corresponden, en el mismo orden, a las seis vulnerabilidades de
[`01-reporte-pentest.md`](../pentest/01-reporte-pentest.md). La V1 las incumple y la V2
debe cumplirlas todas.

### S-01 Inyección SQL
- **Cuando** se envía SQL en el correo del login o en la búsqueda,
- **entonces** se trata como texto: no hay sesión ni se filtran datos de otras tablas.

### S-02 Control de acceso
- **Cuando** alguien sin sesión, o un agente que no es el dueño, intenta editar o borrar
  un departamento,
- **entonces** recibe 401 o 403 y el departamento no cambia.
- El dueño y el administrador sí pueden.

### S-03 Datos sensibles
- El perfil de un usuario solo lo ven él mismo y el administrador.
- Ninguna respuesta incluye la contraseña, que se guarda con hash bcrypt.
- Un token firmado con el secreto que estaba en el código de la V1 se rechaza.

### S-04 XSS almacenado
- **Cuando** un nombre, una dirección o una descripción contiene HTML con JavaScript,
- **entonces** la página principal y el panel lo muestran como texto y no lo ejecutan.

### S-05 Configuración
- Las respuestas incluyen cabeceras de seguridad y no revelan `X-Powered-By`.
- CORS solo autoriza los orígenes configurados.
- Los errores no muestran detalles internos.

### S-06 Fuerza bruta
- **Cuando** una IP supera 5 intentos de login en 15 minutos,
- **entonces** recibe 429, aunque falsifique la cabecera `X-Forwarded-For`.

### S-07 La CSP protege sin romper la interfaz
- La CSP no permite JavaScript en línea y bloquea un `onerror` inyectado.
- El mapa, los estilos y los botones funcionan sin violaciones de la CSP.
- Solo con `HTTPS=true` se envían HSTS y `upgrade-insecure-requests`.
