const path = require('path');
const Database = require('better-sqlite3');

// DB_PATH permite guardar la base fuera del código (por ejemplo, en un volumen de Docker).
const db = new Database(process.env.DB_PATH || path.join(__dirname, 'depas.db'));
module.exports = db;
