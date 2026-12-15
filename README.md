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
   corregidas, y un segundo reporte, `pentest/02-reporte-mitigacion.md`,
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

## Cómo correr esta versión (V1, vulnerable)

> **Solo para uso local.** Esta rama contiene vulnerabilidades a propósito.

La V1 necesita **Node.js 20**: usa `better-sqlite3` 11, que no publica un binario para
Node.js 24. La forma más simple es ejecutarla con Docker, sin cambiar el Node del equipo:

```bash
docker compose -f pentest/docker-compose.v1.yml up -d --force-recreate
```

Tarda alrededor de un minuto en responder en http://localhost:3000. Cada
`--force-recreate` empieza con la base recién creada. Para detenerla:

```bash
docker compose -f pentest/docker-compose.v1.yml down
```

Si ya tienes Node.js 20 instalado:

```bash
cd backend
npm ci
npm run seed      # crea backend/db/depas.db con datos de ejemplo (borra los anteriores)
npm start         # http://localhost:3000
```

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
- Panel de agente: inicio de sesión y publicación de departamentos.
- Solo mediante la API, sin formulario en la web: registro de agentes
  (`POST /api/auth/registro`), alta de edificios, y edición y borrado de departamentos.

## Pruebas de penetración

El reporte está en [`pentest/01-reporte-pentest.md`](./pentest/01-reporte-pentest.md) y la
evidencia original, en [`pentest/capturas/`](./pentest/capturas). Las capturas de pantalla de las
seis vulnerabilidades están en [`pentest/evidencias/capturas/`](./pentest/evidencias/capturas).

> El reporte enlaza a `02-reporte-mitigacion.md`, que pertenece a la segunda entrega y por eso
> no existe en esta rama. Está en la rama
> [`fix/mitigacion-vulnerabilidades`](https://github.com/Sofia-Itusaca/DEPAS-APP/blob/fix/mitigacion-vulnerabilidades/pentest/02-reporte-mitigacion.md).
> El reporte original se conserva sin cambios.

Para repetir los 10 ataques, con la aplicación recién iniciada y desde Bash (en Windows, Git Bash):

```bash
bash pentest/scripts/test_vulnerabilidades.sh
```

Los resultados se guardan en una carpeta nueva dentro de `pentest/ejecuciones/`; las
evidencias originales nunca se sobrescriben.

## Especificaciones y arnés de pruebas

[`specs/`](./specs) describe qué debe hacer la aplicación y [`tests/`](./tests) lo comprueba
automáticamente, incluida la interfaz en Microsoft Edge. Con la aplicación recién iniciada:

```bash
cd tests
npm ci
npm test
npm run xss -- v1     # demuestra en el navegador el XSS almacenado
```

Para repetir las capturas, reinicia antes la aplicación con `--force-recreate`:

```bash
npm run capturas -- v1
```

El arnés funciona con Node.js 20.10 o superior. Para usar Google Chrome, define
`NAVEGADOR=chrome`.

Resultados guardados de esta versión: [`tests/resultados/`](./tests/resultados) y
[`pentest/capturas-xss/v1/`](./pentest/capturas-xss/v1).
