// backend/db.js
// Configuration de la connexion MySQL avec mysql2 - Optimisée pour trafic élevé

const mysql = require('mysql2');
require('dotenv').config();

// Configuration optimisée pour trafic élevé
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'zietabus',
  waitForConnections: true,
  connectionLimit: 20, // Augmenté pour trafic élevé
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // Timeouts
  acquireTimeout: 60000,
  timeout: 60000,
  // Réutiliser les connexions
  reconnect: true,
  // Pool de connexions
  multipleStatements: false
});

// Gestion des erreurs de connexion
pool.on('connection', (connection) => {
  console.log('Nouvelle connexion MySQL établie:', connection.threadId);
});

pool.on('error', (err) => {
  console.error('Erreur pool MySQL:', err);
  if (err.code === 'PROTOCOL_CONNECTION_LOST') {
    console.log('Tentative de reconnexion...');
  }
});

// Test de connexion au démarrage
pool.getConnection((err, connection) => {
  if (err) {
    console.error('Erreur connexion MySQL:', err.message);
  } else {
    console.log('✅ Connexion MySQL réussie');
    connection.release();
  }
});

module.exports = pool;