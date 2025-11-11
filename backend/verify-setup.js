// Script de vérification automatique de la configuration
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

console.log('🔍 Vérification de la configuration ZietaBus...\n');

let errors = [];
let warnings = [];
let success = [];

// 1. Vérifier .env
if (!fs.existsSync('.env')) {
  errors.push('❌ Fichier .env manquant');
} else {
  success.push('✅ Fichier .env existe');
}

// 2. Vérifier variables requises
const requiredVars = [
  { name: 'JWT_SECRET', desc: 'Secret JWT pour l\'authentification' },
  { name: 'MTN_SUBSCRIPTION_KEY', desc: 'Clé d\'abonnement MTN' },
  { name: 'MTN_API_USER_ID', desc: 'ID utilisateur API MTN' },
  { name: 'MTN_API_KEY', desc: 'Clé API MTN' },
  { name: 'AIRTEL_CLIENT_ID', desc: 'Client ID Airtel' },
  { name: 'AIRTEL_CLIENT_SECRET', desc: 'Client Secret Airtel' },
  { name: 'STRIPE_SECRET_KEY', desc: 'Clé secrète Stripe' }
];

const optionalVars = [
  { name: 'MTN_BASE_URL', desc: 'URL de base MTN (défaut: sandbox)' },
  { name: 'AIRTEL_BASE_URL', desc: 'URL de base Airtel' },
  { name: 'STRIPE_WEBHOOK_SECRET', desc: 'Secret webhook Stripe (requis pour webhooks)' }
];

console.log('📋 Variables d\'environnement :');
requiredVars.forEach(({ name, desc }) => {
  if (!process.env[name]) {
    errors.push(`❌ ${name} non configuré - ${desc}`);
  } else {
    success.push(`✅ ${name} configuré`);
  }
});

optionalVars.forEach(({ name, desc }) => {
  if (!process.env[name]) {
    warnings.push(`⚠️  ${name} non configuré - ${desc}`);
  } else {
    success.push(`✅ ${name} configuré`);
  }
});

// 3. Vérifier services
console.log('\n📁 Fichiers :');
if (!fs.existsSync('services/paymentServices.js')) {
  errors.push('❌ services/paymentServices.js manquant');
} else {
  success.push('✅ services/paymentServices.js existe');
}

if (!fs.existsSync('database/20251106_add_reference_paiement.sql')) {
  warnings.push('⚠️  Migration SQL manquante (optionnel)');
} else {
  success.push('✅ Migration SQL existe');
}

// 4. Vérifier Stripe installé
console.log('\n📦 Dépendances :');
try {
  require('stripe');
  success.push('✅ Stripe SDK installé');
} catch {
  errors.push('❌ Stripe SDK non installé → npm install');
}

// 5. Vérifier structure base de données (optionnel)
async function checkDatabase() {
  try {
    const pool = require('./db');
    const connection = await pool.promise().getConnection();
    
    // Vérifier colonne reference_paiement
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'paiement' 
      AND COLUMN_NAME = 'reference_paiement'
    `);
    
    if (columns.length === 0) {
      warnings.push('⚠️  Colonne reference_paiement manquante → Appliquer migration SQL');
    } else {
      success.push('✅ Colonne reference_paiement existe dans la base de données');
    }
    
    connection.release();
  } catch (error) {
    warnings.push(`⚠️  Impossible de vérifier la base de données : ${error.message}`);
  }
}

// 6. Vérifier syntaxe des services
console.log('\n🔧 Syntaxe :');
try {
  require('./services/paymentServices');
  success.push('✅ services/paymentServices.js syntaxe OK');
} catch (error) {
  errors.push(`❌ Erreur syntaxe paymentServices.js : ${error.message}`);
}

// 7. Vérifier endpoints dans server.js
try {
  const serverContent = fs.readFileSync('server.js', 'utf8');
  if (serverContent.includes('/api/payments/initiate')) {
    success.push('✅ Endpoint /api/payments/initiate présent');
  } else {
    errors.push('❌ Endpoint /api/payments/initiate manquant');
  }
  
  if (serverContent.includes('/api/webhooks/stripe')) {
    success.push('✅ Webhook Stripe configuré');
  } else {
    warnings.push('⚠️  Webhook Stripe non configuré');
  }
} catch (error) {
  warnings.push(`⚠️  Impossible de vérifier server.js : ${error.message}`);
}

// Afficher les résultats
console.log('\n' + '='.repeat(60));
console.log('📊 RÉSUMÉ DE LA VÉRIFICATION');
console.log('='.repeat(60));

if (success.length > 0) {
  console.log('\n✅ Succès :');
  success.forEach(msg => console.log('  ' + msg));
}

if (warnings.length > 0) {
  console.log('\n⚠️  Avertissements :');
  warnings.forEach(msg => console.log('  ' + msg));
}

if (errors.length > 0) {
  console.log('\n❌ Erreurs :');
  errors.forEach(msg => console.log('  ' + msg));
}

console.log('\n' + '='.repeat(60));

if (errors.length === 0) {
  console.log('✅ Toutes les vérifications critiques sont passées !');
  if (warnings.length > 0) {
    console.log('⚠️  Vérifiez les avertissements avant le déploiement.');
  }
  process.exit(0);
} else {
  console.log(`❌ ${errors.length} erreur(s) critique(s) trouvée(s)`);
  console.log('Corrigez ces erreurs avant de continuer.');
  process.exit(1);
}

// Vérifier la base de données (asynchrone)
checkDatabase().then(() => {
  console.log('\n✅ Vérification terminée');
}).catch(() => {
  // Déjà géré dans la fonction
});

