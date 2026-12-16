# DEPAS--APP InmoSelva — Venta de departamentos (Tingo María)

Aplicación web para publicar y buscar departamentos en venta, organizados por edificio,
con ubicación geográfica (mapa) y datos propios de cada departamento (piso, área,
habitaciones, precio, estado). Proyecto de curso de Ingeniería de Sistemas: incluye
**pruebas de penetración** sobre la propia aplicación y su **mitigación**.

## Estructura del repositorio y de los pull requests

Este repositorio se entrega en dos ramas / pull requests, tal como pide la consigna:

1. **`pentest/evidencias`** (PR #1) — la aplicación en su primera versión (V1), con las
   vulnerabilidades encontradas documentadas y con evidencia real (capturas de `curl`)
   en [`pentest/01-reporte-pentest.md`](./pentest/01-reporte-pentest.md).
2. **`fix/mitigacion-vulnerabilidades`** (PR #2) — el mismo código con las vulnerabilidades
   corregidas, y un segundo reporte, [`pentest/02-reporte-mitigacion.md`](./pentest/02-reporte-mitigacion.md),
   que repite las mismas pruebas para demostrar que ya no son explotables.

## Demostración del despliegue en AWS

En el siguiente video se muestra el proceso de inicio y apagado de DEPAS-APP V2 en Amazon Web Services (AWS), utilizando Docker y una instancia EC2.

**Evidencias de la demostración:**
- Inicio de la instancia EC2.
- Levantamiento de la aplicación mediante Docker.
- Verificación del estado del contenedor.
- Acceso a la plataforma y comprobación de sus funcionalidades.
- Apagado controlado de Docker y de la instancia EC2.

## Demostración del despliegue en AWS

<a href="https://github.com/Sofia-Itusaca/DEPAS-APP/raw/refs/heads/main/DEPAS--APP.mp4">
  <img src="docs/evidencias/depas-demo.png"
       alt="Ver demostración de DEPAS-APP V2"
       width="850">
</a>

*Demostración del inicio, verificación funcional y apagado de DEPAS-APP V2 en AWS EC2.*

## Stack y decisiones (supuestos)

- **Backend:** Node.js + Express + SQLite (`better-sqlite3`). Se usó SQLite en vez de
  PostgreSQL para que el entorno de pruebas sea autocontenido y reproducible sin
  depender de un servicio externo; el código de acceso a datos está aislado en
  `backend/db/` y `backend/routes/`, así que migrar a PostgreSQL más adelante (por
  ejemplo con `pg` + consultas parametrizadas, que es el mismo patrón que ya se usa
  aquí) es un cambio acotado.
- **Frontend:** HTML/CSS/JS plano + Leaflet.js (mapa con OpenStreetMap, sin necesidad
  de API key) en vez de React, para mantener el foco del ejercicio en la seguridad del
  backend sin añadir un paso de compilación. La estructura de componentes es simple
  de migrar a React si el curso lo exige.

## Cómo correr el proyecto

Requiere Node.js 20 o superior (probado con Node.js 24).

```bash
cd backend
npm ci
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copia el valor que imprime el último comando en `JWT_SECRET`, dentro de `backend/.env`.
La aplicación no arranca si falta esa variable. Después:

```bash
npm run seed      # crea backend/db/depas.db con datos de ejemplo (borra los anteriores)
npm start         # http://localhost:3000
```

| Variable | Para qué sirve | Valor en local |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `JWT_SECRET` | Firma de las sesiones; obligatoria | Uno propio y aleatorio |
| `FRONTEND_ORIGIN` | Orígenes autorizados por CORS | `http://localhost:3000` |
| `HTTPS` | `true` solo si se accede por HTTPS | `false` |
| `TRUST_PROXY` | Número de proxies inversos delante de la app | `0` |
| `DB_PATH` | Ruta de la base de datos (opcional) | Sin definir |

El archivo `.env` contiene secretos y no se sube al repositorio.

### Con Docker

Con `backend/.env` ya creado:

```bash
docker compose up -d --build   # http://localhost:3000
```

Comandos, arquitectura y decisiones: [`docs/docker.md`](./docs/docker.md).

### Datos de prueba

Usuarios de prueba (ver `backend/db/init.js`):

| Rol | Correo | Contraseña |
|---|---|---|
| Agente | rosa@inmoselva.pe | rosa2024 |
| Agente | jhon@inmoselva.pe | jhon2024 |
| Admin | admin@inmoselva.pe | AdminSelva#2024 |

El sitio público está en `/` (mapa + listado) y el panel de agente en `/admin.html`.

## Funcionalidad

- Mapa con la ubicación geográfica de cada edificio (Leaflet + OpenStreetMap).
- Listado de edificios y, por edificio, sus departamentos (piso, número, área,
  habitaciones, baños, precio, estado, descripción).
- Panel de agente: inicio de sesión, publicación de departamentos y cambio de su estado
  de venta (disponible, reservado o vendido). Cada agente administra solo los suyos.
- Solo mediante la API, sin formulario en la web: registro de agentes
  (`POST /api/auth/registro`), alta de edificios, y edición de los demás datos y borrado
  de departamentos.

## Especificaciones y arnés de pruebas

[`specs/`](./specs) describe qué debe hacer la aplicación (`F-01` a `F-10`) y qué ataques
debe resistir (`S-01` a `S-07`). [`tests/`](./tests) lo comprueba automáticamente, incluida
la interfaz en Microsoft Edge:

```bash
cd tests
npm ci
npm test
npm run xss -- v2     # prueba en el navegador que el XSS ya no se ejecuta
npm run capturas -- v2   # repite las capturas de las seis mitigaciones
```

Requiere haber hecho `npm ci` en `backend`, e internet para el mapa. El arnés inicia la
aplicación por su cuenta con una base temporal: no necesita `.env` ni toca tus datos. Para
usar Google Chrome, define `NAVEGADOR=chrome`.

| Resultado guardado | Versión | Aprobadas |
|---|---|---|
| [`v1-funcional.txt`](./tests/resultados/v1-funcional.txt) | V1 | 9 de 9 |
| [`v1-seguridad.txt`](./tests/resultados/v1-seguridad.txt) | V1 | 0 de 7: confirma que es vulnerable |
| [`v2.txt`](./tests/resultados/v2.txt) | V2 | 18 de 18 |

Los totales de `v1-funcional.txt` y `v2.txt` incluyen una prueba que verifica que cada
especificación tenga la suya.

## Pentest y mitigación

Ver la carpeta [`pentest/`](./pentest) para el detalle completo: metodología,
vulnerabilidades encontradas (mapeadas a OWASP Top 10 2021), evidencia cruda en
`pentest/capturas/`, y el reporte de mitigación con las mismas pruebas repetidas
sobre el código corregido y un anexo con la revisión posterior. La ejecución del XSS en un
navegador real está en [`pentest/capturas-xss/`](./pentest/capturas-xss).

Las capturas de pantalla de las seis vulnerabilidades y de sus mitigaciones están en
[`pentest/evidencias/capturas/`](./pentest/evidencias/capturas).

### Repetir las pruebas

Con la base recién creada y el servidor recién iniciado, desde Bash (en Windows, Git Bash):

```bash
bash pentest/scripts/test_mitigacion.sh
```

Los resultados se guardan en una carpeta nueva dentro de `pentest/ejecuciones/`, de modo
que las evidencias originales nunca se sobrescriben. Para probar otro puerto:
`BASE_URL=http://localhost:8080 bash pentest/scripts/test_mitigacion.sh`.

`test_vulnerabilidades.sh` ataca la V1, que se conserva en el commit `2e43ec8` y necesita
Node.js 20. Para abrirla en una carpeta aparte, sin tocar esta:

```bash
git worktree add ../depas-v1 2e43ec8
```

[El README de ese commit](https://github.com/Sofia-Itusaca/DEPAS-APP/blob/2e43ec8/README.md) explica cómo ejecutarla con Docker.

## Galería de evidencias gráficas

Capturas reales de los ataques, ejecutados en un entorno local contra cada versión. Haz clic
en una imagen para verla en tamaño completo. Las de fondo blanco con texto muestran la petición
HTTP y la respuesta recibida. Las cuentas y contraseñas son datos de ejemplo.

Fecha, herramienta y resultado de cada captura: [índice de evidencias](./pentest/evidencias/capturas/README.md).

### V1 — Aplicación vulnerable

#### V1 · SQL Injection

| SQL inyectado en el correo, con una contraseña inventada | Se abre el panel sin conocer la contraseña |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-01/01-login-payload.png" alt="V1: SQL inyectado en el correo, con una contraseña inventada" width="400"> | <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-01/02-login-resultado.png" alt="V1: Se abre el panel sin conocer la contraseña" width="400"> |

| El buscador devuelve correos y contraseñas |
|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-01/03-busqueda-union.png" alt="V1: El buscador devuelve correos y contraseñas" width="600"> |

#### V1 · Control de acceso

| Departamento de Jhon antes del ataque: S/ 150,000 | Después del ataque de Rosa: S/ 1 |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-02/01-antes.png" alt="V1: Departamento de Jhon antes del ataque: S/ 150,000" width="200"> | <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-02/03-despues.png" alt="V1: Después del ataque de Rosa: S/ 1" width="200"> |

| La API acepta que Rosa edite un departamento ajeno | Borrado sin iniciar sesión: HTTP 200 |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-02/02-editar-ajeno.png" alt="V1: La API acepta que Rosa edite un departamento ajeno" width="400"> | <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-02/04-borrar-sin-sesion.png" alt="V1: Borrado sin iniciar sesión: HTTP 200" width="400"> |

#### V1 · Exposición de datos

| El perfil del administrador muestra su contraseña sin iniciar sesión |
|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-03/01-perfil-sin-sesion.png" alt="V1: El perfil del administrador muestra su contraseña sin iniciar sesión" width="600"> |

#### V1 · XSS almacenado

| El código se ejecuta y cambia el título de la página | El HTML se interpreta: imagen rota |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-04/02-pagina-del-visitante.png" alt="V1: El código se ejecuta y cambia el título de la página" width="400"> | <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-04/03-ficha.png" alt="V1: El HTML se interpreta: imagen rota" width="335"> |

| Se publica una descripción con JavaScript |
|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-04/01-publicacion.png" alt="V1: Se publica una descripción con JavaScript" width="600"> |

#### V1 · Configuración de seguridad

| Un sitio de otro origen lee la API |
|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-05/01-cors-otro-origen.png" alt="V1: Un sitio de otro origen lee la API" width="400"> |

| CORS abierto y sin cabeceras de seguridad | El error revela rutas internas |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-05/02-cabeceras.png" alt="V1: CORS abierto y sin cabeceras de seguridad" width="400"> | <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-05/03-errores.png" alt="V1: El error revela rutas internas" width="400"> |

#### V1 · Fuerza bruta

| Siete intentos fallidos sin ningún bloqueo |
|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-06/01-septimo-intento.png" alt="V1: Siete intentos fallidos sin ningún bloqueo" width="400"> |

| El octavo intento, con la clave correcta, entra |
|:---:|
| <img src="./pentest/evidencias/capturas/V1-vulnerable/vulnerabilidad-06/02-intento-siguiente.png" alt="V1: El octavo intento, con la clave correcta, entra" width="600"> |

### V2 — Aplicación con vulnerabilidades mitigadas

#### V2 · SQL Injection

| El mismo SQL inyectado en el correo | Acceso rechazado: «Credenciales inválidas» |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-01/01-login-payload.png" alt="V2: El mismo SQL inyectado en el correo" width="400"> | <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-01/02-login-resultado.png" alt="V2: Acceso rechazado: «Credenciales inválidas»" width="400"> |

| La búsqueda no devuelve datos |
|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-01/03-busqueda-union.png" alt="V2: La búsqueda no devuelve datos" width="600"> |

#### V2 · Control de acceso

| Departamento de Jhon antes del ataque: S/ 150,000 | Después del ataque: sigue en S/ 150,000 |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-02/01-antes.png" alt="V2: Departamento de Jhon antes del ataque: S/ 150,000" width="200"> | <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-02/03-despues.png" alt="V2: Después del ataque: sigue en S/ 150,000" width="200"> |

| La API rechaza la edición de Rosa: HTTP 403 | Borrado sin iniciar sesión: HTTP 401 |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-02/02-editar-ajeno.png" alt="V2: La API rechaza la edición de Rosa: HTTP 403" width="400"> | <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-02/04-borrar-sin-sesion.png" alt="V2: Borrado sin iniciar sesión: HTTP 401" width="400"> |

#### V2 · Exposición de datos

| Sin iniciar sesión: HTTP 401 | Perfil ajeno: HTTP 403. El propio, sin contraseña |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-03/01-perfil-sin-sesion.png" alt="V2: Sin iniciar sesión: HTTP 401" width="400"> | <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-03/02-perfil-con-sesion.png" alt="V2: Perfil ajeno: HTTP 403. El propio, sin contraseña" width="400"> |

#### V2 · XSS almacenado

| El código no se ejecuta: el título no cambia | El HTML se muestra como texto |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-04/02-pagina-del-visitante.png" alt="V2: El código no se ejecuta: el título no cambia" width="400"> | <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-04/03-ficha.png" alt="V2: El HTML se muestra como texto" width="335"> |

| Se publica la misma descripción con JavaScript |
|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-04/01-publicacion.png" alt="V2: Se publica la misma descripción con JavaScript" width="600"> |

#### V2 · Configuración de seguridad

| El navegador bloquea al sitio de otro origen |
|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-05/01-cors-otro-origen.png" alt="V2: El navegador bloquea al sitio de otro origen" width="400"> |

| CORS restringido y cabeceras de seguridad activas | El error solo muestra un mensaje genérico |
|:---:|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-05/02-cabeceras.png" alt="V2: CORS restringido y cabeceras de seguridad activas" width="400"> | <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-05/03-errores.png" alt="V2: El error solo muestra un mensaje genérico" width="400"> |

#### V2 · Fuerza bruta

| Bloqueo por demasiados intentos |
|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-06/01-septimo-intento.png" alt="V2: Bloqueo por demasiados intentos" width="400"> |

| Sigue bloqueado aun con la clave correcta: HTTP 429 |
|:---:|
| <img src="./pentest/evidencias/capturas/V2-corregida/mitigacion-06/02-intento-siguiente.png" alt="V2: Sigue bloqueado aun con la clave correcta: HTTP 429" width="600"> |
