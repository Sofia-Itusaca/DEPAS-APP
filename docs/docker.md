# Docker: arquitectura y decisiones

## Arquitectura analizada

| Pieza | Cómo funciona |
|---|---|
| Frontend | HTML, CSS y JS estáticos, sin compilación. Los sirve el propio Express. |
| API | Express, en el mismo proceso y puerto que el frontend (3000). |
| Base de datos | SQLite: un archivo que abre directamente el proceso de Node. |
| Servicios externos | Leaflet (cdnjs), Google Fonts y mapas de OpenStreetMap; los pide el navegador. |

Docker empaqueta esta arquitectura sin cambiarla.

## Decisiones

| Decisión | Motivo |
|---|---|
| Un solo contenedor | Frontend y API ya son un único proceso. SQLite no es un servidor, así que no necesita contenedor propio. |
| Una sola réplica | El archivo SQLite y el contador de intentos de login pertenecen a un único proceso. |
| `node:24-bookworm-slim` | `better-sqlite3` publica un binario para esta combinación y no hay que compilar. |
| Base en el volumen `depas-data` | Los datos sobreviven al reconstruir o reemplazar el contenedor. |
| Datos de ejemplo solo si no hay base | `npm run seed` borra las tablas; repetirlo en cada arranque perdería los datos. |
| Usuario `node`, sistema de solo lectura y sin privilegios | Limita el daño si alguien compromete la app. Solo se puede escribir en `/data` y `/tmp`. |
| Puerto publicado solo en `127.0.0.1` | Evita exponer la app por accidente. Se cambia con `APP_BIND`. |
| Secretos en `backend/.env` | Se leen al arrancar. `.dockerignore` impide que entren en la imagen. |

## Uso

Requiere haber creado `backend/.env` (ver el README).

```bash
docker compose up -d --build   # construir y encender
docker compose ps              # estado (debe decir "healthy")
docker compose logs -f app     # registros
docker compose restart         # reiniciar (no relee backend/.env)
docker compose up -d --force-recreate   # aplicar cambios de backend/.env
docker compose stop            # apagar
docker compose down            # eliminar el contenedor; conserva los datos
```

`docker compose down -v` elimina también el volumen, es decir, **toda la base de datos**.

Para usar otro puerto: `APP_PORT=8080 docker compose up -d`.

## HTTP y HTTPS

| Acceso | `HTTPS` | `TRUST_PROXY` | `FRONTEND_ORIGIN` |
|---|---|---|---|
| HTTP directo | `false` | `0` | `http://localhost:3000` |
| HTTPS con un proxy inverso delante | `true` | `1` | `https://el-dominio` |

La app no gestiona certificados: para HTTPS necesita un proxy inverso delante.

## Pendiente antes de desplegar en AWS

- Elegir el proxy inverso, el dominio y el certificado. Es un componente nuevo en la arquitectura.
- Cambiar las contraseñas de los usuarios de ejemplo: están publicadas en el README,
  incluida la del administrador.
