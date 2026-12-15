# InmoSelva — Venta de departamentos (Tingo María)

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
- Registro/login de agentes y publicación de nuevos departamentos desde el panel.

## Pentest y mitigación

Ver la carpeta [`pentest/`](./pentest) para el detalle completo: metodología,
vulnerabilidades encontradas (mapeadas a OWASP Top 10 2021), evidencia cruda en
`pentest/capturas/`, y el reporte de mitigación con las mismas pruebas repetidas
sobre el código corregido.

### Repetir las pruebas

Con la base recién creada y el servidor recién iniciado, desde Bash (en Windows, Git Bash):

```bash
bash pentest/scripts/test_mitigacion.sh
```

Los resultados se guardan en una carpeta nueva dentro de `pentest/ejecuciones/`, de modo
que las evidencias originales nunca se sobrescriben. Para probar otro puerto:
`BASE_URL=http://localhost:8080 bash pentest/scripts/test_mitigacion.sh`.

`test_vulnerabilidades.sh` ataca la versión V1 (rama `pentest/evidencias`), que usa una
versión de `better-sqlite3` sin binario para Node.js 24: ejecútala con Node.js 20.
