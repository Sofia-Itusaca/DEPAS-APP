// db/init.js
// Crea el esquema y carga datos de prueba. Se ejecuta con: npm run seed
require('dotenv').config();
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'depas.db');
const db = new Database(DB_PATH);

db.exec(`
DROP TABLE IF EXISTS departamentos;
DROP TABLE IF EXISTS edificios;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  rol TEXT NOT NULL DEFAULT 'agente'
);

CREATE TABLE edificios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  direccion TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  agente_id INTEGER NOT NULL REFERENCES usuarios(id)
);

CREATE TABLE departamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  edificio_id INTEGER NOT NULL REFERENCES edificios(id),
  agente_id INTEGER NOT NULL REFERENCES usuarios(id),
  piso INTEGER NOT NULL,
  numero TEXT NOT NULL,
  area_m2 REAL NOT NULL,
  habitaciones INTEGER NOT NULL,
  banos INTEGER NOT NULL,
  precio REAL NOT NULL,
  estado TEXT NOT NULL DEFAULT 'disponible',
  descripcion TEXT NOT NULL
);
`);

// CORRECCIÓN: las contraseñas se guardan hasheadas con bcrypt, nunca en texto plano.
const insUser = db.prepare('INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)');
const u1 = insUser.run('Rosa Pinedo', 'rosa@inmoselva.pe', bcrypt.hashSync('rosa2024', 10), 'agente');
const u2 = insUser.run('Jhon Tello', 'jhon@inmoselva.pe', bcrypt.hashSync('jhon2024', 10), 'agente');
insUser.run('Admin', 'admin@inmoselva.pe', bcrypt.hashSync('AdminSelva#2024', 10), 'admin');

const insEdif = db.prepare('INSERT INTO edificios (nombre, direccion, lat, lng, agente_id) VALUES (?, ?, ?, ?, ?)');
const e1 = insEdif.run('Residencial Amazonas', 'Jr. Raimondi 450, Tingo María', -9.2940, -75.9980, u1.lastInsertRowid);
const e2 = insEdif.run('Torres del Huallaga', 'Av. Alameda Perú 820, Tingo María', -9.2981, -76.0012, u1.lastInsertRowid);
const e3 = insEdif.run('Edificio Monte Verde', 'Jr. Chiclayo 210, Tingo María', -9.2905, -75.9950, u2.lastInsertRowid);

const insDepa = db.prepare(`INSERT INTO departamentos
  (edificio_id, agente_id, piso, numero, area_m2, habitaciones, banos, precio, estado, descripcion)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

insDepa.run(e1.lastInsertRowid, u1.lastInsertRowid, 3, '301', 78.5, 2, 2, 185000, 'disponible',
  'Departamento con vista al río Huallaga, acabados en cerámico y cocina equipada.');
insDepa.run(e1.lastInsertRowid, u1.lastInsertRowid, 5, '502', 95.0, 3, 2, 230000, 'disponible',
  'Amplio departamento familiar, balcón y dos cocheras techadas.');
insDepa.run(e2.lastInsertRowid, u1.lastInsertRowid, 1, '101', 60.0, 1, 1, 120000, 'reservado',
  'Ideal para estudiantes de la UNAS, a 10 minutos a pie del campus.');
insDepa.run(e3.lastInsertRowid, u2.lastInsertRowid, 2, '204', 70.0, 2, 1, 150000, 'disponible',
  'Departamento interior con buena ventilación cruzada y area de lavanderia.');

console.log('Base de datos inicializada en', DB_PATH);
console.log('Usuarios de prueba:');
console.log(' - rosa@inmoselva.pe / rosa2024 (agente)');
console.log(' - jhon@inmoselva.pe / jhon2024 (agente)');
console.log(' - admin@inmoselva.pe / AdminSelva#2024 (admin)');
