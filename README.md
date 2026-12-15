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
- Ambas decisiones se pueden revertir fácilmente — avísame si prefieres que lo adapte
  a PostgreSQL/React antes de entregarlo.

## Cómo correr el proyecto

```bash
cd backend
npm install
npm run seed      # crea backend/db/depas.db con datos de ejemplo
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
- Registro/login de agentes y publicación de nuevos departamentos desde el panel.

## Pentest y mitigación

Ver la carpeta [`pentest/`](./pentest) para el detalle completo: metodología,
vulnerabilidades encontradas (mapeadas a OWASP Top 10 2021), evidencia cruda en
`pentest/capturas/`, y el reporte de mitigación con las mismas pruebas repetidas
sobre el código corregido.
