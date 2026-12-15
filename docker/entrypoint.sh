#!/bin/sh
# Crea la base con datos de ejemplo solo la primera vez. "npm run seed" borra las
# tablas, así que nunca debe ejecutarse sobre una base que ya existe.
set -e

if [ ! -f "$DB_PATH" ]; then
  echo "No existe $DB_PATH: se crea con los datos de ejemplo."
  # Se crea con otro nombre y se renombra al final: si algo falla a la mitad,
  # no queda una base incompleta.
  rm -f "$DB_PATH.tmp"
  DB_PATH="$DB_PATH.tmp" node db/init.js
  mv "$DB_PATH.tmp" "$DB_PATH"
fi

exec node server.js
