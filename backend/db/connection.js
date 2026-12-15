const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'depas.db'));
module.exports = db;
