// backend/test-db-connection.js
// Script pour tester la connexion à la base de données

const pool = require('./db');

pool.getConnection((err, connection) => {
  if (err) {
    console.error('Erreur de connexion à la base de données :', err.message);
    process.exit(1);
  }
  console.log('Connexion à la base de données réussie !');
  connection.release();
  process.exit(0);
});
