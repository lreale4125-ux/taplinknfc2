require('dotenv').config();
const app = require('./src/app');
const db = require('./src/db/connection');

const PORT = process.env.PORT || 3002;

// Gestione chiusura sicura
process.on('SIGINT', () => {
  console.log('🛑 Closing database connection...');
  db.close();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`✅ Secure Server running on port ${PORT}`);
  console.log(`🛡️  Environment: ${process.env.NODE_ENV || 'development'}`);
});