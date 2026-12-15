# Imagen de la versión corregida (V2): API + frontend en un solo servicio.
# Las decisiones están explicadas en docs/docker.md.
FROM node:24-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app/backend

# Primero las dependencias, para reutilizar la caché si solo cambia el código.
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY backend/ ./
COPY frontend/ /app/frontend/
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/entrypoint.sh

# La base de datos vive en /data (volumen), fuera del código.
RUN mkdir /data && chown node:node /data
ENV DB_PATH=/data/depas.db PORT=3000
VOLUME /data

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/edificios').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]

ENTRYPOINT ["entrypoint.sh"]
