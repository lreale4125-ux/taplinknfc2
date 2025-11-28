const Database = require('better-sqlite3');
const path = require('path');

// Risolvi il path assoluto
const dbPath = process.env.DATABASE_PATH 
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(__dirname, '../../database.db');

console.log(`🔌 Connecting to database at: ${dbPath}`);

const db = new Database(dbPath, { 
  verbose: process.env.NODE_ENV === 'development' ? console.log : null 
});

// Ottimizzazioni WAL (Write-Ahead Logging) per concorrenza
db.pragma('journal_mode = WAL');

module.exports = db;