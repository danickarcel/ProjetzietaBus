# ✅ Guide de Vérification Complète - ZietaBus

Ce guide vous permet de vérifier que tous les composants sont correctement configurés et fonctionnels.

## 📋 Checklist de Vérification

### 1. ✅ Vérification de la Base de Données

#### Vérifier que la colonne `reference_paiement` existe

```sql
-- Connectez-vous à MySQL
mysql -u root -p zietabus

-- Vérifier la structure de la table paiement
DESCRIBE paiement;

-- Vous devriez voir la colonne reference_paiement
```

**Résultat attendu** :
```
+---------------------+--------------+------+-----+---------+----------------+
| Field               | Type         | Null | Key | Default | Extra          |
+---------------------+--------------+------+-----+---------+----------------+
| id_paiement         | int(11)      | NO   | PRI | NULL    | auto_increment |
| id_reservation      | int(8)       | NO   |     | NULL    |                |
| montant             | int(20)      | NO   |     | NULL    |                |
| mode_paiement       | varchar(6)   | NO   |     | NULL    |                |
| statut              | varchar(200) | NO   |     | NULL    |                |
| reference_paiement  | varchar(255) | YES  |     | NULL    |                | ← DOIT EXISTER
| date                | date         | NO   |     | NULL    |                |
+---------------------+--------------+------+-----+---------+----------------+
```

**Si la colonne n'existe pas** :
```bash
mysql -u root -p zietabus < backend/database/20251106_add_reference_paiement.sql
```

### 2. ✅ Vérification des Dépendances Backend

```bash
cd backend
npm list stripe
```

**Résultat attendu** : `stripe@14.x.x` installé

**Si Stripe n'est pas installé** :
```bash
cd backend
npm install
```

### 3. ✅ Vérification des Variables d'Environnement Backend

```bash
cd backend

# Vérifier que le fichier .env existe
ls -la .env

# Vérifier le contenu (sans afficher les valeurs sensibles)
cat .env | grep -E "^(MTN_|AIRTEL_|STRIPE_)" | sed 's/=.*/=***/'
```

**Variables requises** :
```
MTN_BASE_URL=***
MTN_SUBSCRIPTION_KEY=***
MTN_API_USER_ID=***
MTN_API_KEY=***
MTN_ENVIRONMENT=***
MTN_CALLBACK_HOST=***
AIRTEL_BASE_URL=***
AIRTEL_CLIENT_ID=***
AIRTEL_CLIENT_SECRET=***
AIRTEL_ENVIRONMENT=***
AIRTEL_COUNTRY=***
AIRTEL_CURRENCY=***
STRIPE_SECRET_KEY=***
STRIPE_WEBHOOK_SECRET=***
STRIPE_CURRENCY=***
```

**Si manquantes, créer/modifier `.env`** :
```bash
cd backend
cp .env.example .env  # Si exemple existe
# Sinon créer manuellement
```

### 4. ✅ Vérification des Fichiers Créés

```bash
# Vérifier que les services existent
ls -la backend/services/paymentServices.js

# Vérifier les migrations
ls -la backend/database/20251106_add_reference_paiement.sql

# Vérifier la documentation
ls -la CONFIGURATION_PAIEMENTS.md
ls -la INTEGRATION_PAIEMENTS_COMPLETE.md
```

**Résultat attendu** : Tous les fichiers doivent exister

### 5. ✅ Test de Syntaxe Backend

```bash
cd backend

# Vérifier la syntaxe Node.js
node -c services/paymentServices.js
node -c server.js
```

**Résultat attendu** : Aucune erreur de syntaxe

### 6. ✅ Test de Démarrage Backend

```bash
cd backend
npm start
```

**Résultat attendu** :
```
Serveur backend sur http://localhost:5000
```

**Vérifier que le serveur répond** :
```bash
curl http://localhost:5000/api/trajets
```

**Résultat attendu** : `[]` ou liste de trajets (JSON)

### 7. ✅ Test des Services de Paiement (Backend)

#### Test 1 : Vérifier que les services se chargent

Créer un fichier de test : `backend/test-payments.js`

```javascript
require('dotenv').config();
const paymentServices = require('./services/paymentServices');

console.log('✅ Services de paiement chargés avec succès');

// Vérifier la configuration
console.log('\nConfiguration :');
console.log('MTN Base URL:', process.env.MTN_BASE_URL || 'NON CONFIGURÉ');
console.log('Airtel Base URL:', process.env.AIRTEL_BASE_URL || 'NON CONFIGURÉ');
console.log('Stripe Secret Key:', process.env.STRIPE_SECRET_KEY ? 'CONFIGURÉ' : 'NON CONFIGURÉ');
```

**Exécuter** :
```bash
cd backend
node test-payments.js
```

**Résultat attendu** : Services chargés sans erreur

#### Test 2 : Test de connexion MTN (Sandbox)

```javascript
// backend/test-mtn.js
require('dotenv').config();
const paymentServices = require('./services/paymentServices');

async function testMTN() {
  try {
    console.log('Test de connexion MTN...');
    const token = await paymentServices.getMTNAccessToken();
    console.log('✅ Token MTN obtenu avec succès');
    console.log('Token:', token.substring(0, 20) + '...');
  } catch (error) {
    console.error('❌ Erreur MTN:', error.message);
  }
}

testMTN();
```

**Exécuter** :
```bash
cd backend
node test-mtn.js
```

**Résultat attendu** : Token obtenu (si clés API configurées)

#### Test 3 : Test Stripe (Sandbox)

```javascript
// backend/test-stripe.js
require('dotenv').config();
const paymentServices = require('./services/paymentServices');

async function testStripe() {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      console.log('⚠️  STRIPE_SECRET_KEY non configuré');
      return;
    }
    
    console.log('Test Stripe...');
    const result = await paymentServices.createStripePaymentIntent({
      amount: 1000,
      currency: 'xaf',
      metadata: { test: 'true' }
    });
    console.log('✅ Payment Intent créé');
    console.log('Client Secret:', result.clientSecret.substring(0, 20) + '...');
  } catch (error) {
    console.error('❌ Erreur Stripe:', error.message);
  }
}

testStripe();
```

**Exécuter** :
```bash
cd backend
node test-stripe.js
```

### 8. ✅ Test des Endpoints API

#### Test 1 : Endpoint Initiation Paiement

```bash
# Créer d'abord une réservation de test
curl -X POST http://localhost:5000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "reservationId": 1,
    "amount": 1000,
    "method": "mtn",
    "phoneNumber": "242061234567"
  }'
```

**Résultat attendu** :
```json
{
  "success": true,
  "paymentId": 1,
  "reference": "ZT...",
  "status": "pending",
  "message": "Paiement initié, en attente de confirmation"
}
```

#### Test 2 : Endpoint Statut Paiement

```bash
# Remplacer 1 par l'ID retourné ci-dessus
curl http://localhost:5000/api/payments/1/status
```

**Résultat attendu** :
```json
{
  "id_paiement": 1,
  "id_reservation": 1,
  "montant": 1000,
  "mode_paiement": "mtn",
  "statut": "en_attente",
  "reference_paiement": "ZT...",
  "date": "2025-11-06"
}
```

#### Test 3 : Endpoint Create Intent (Stripe)

```bash
# Nécessite un token d'authentification
TOKEN="votre_token_jwt"

curl -X POST http://localhost:5000/api/payments/create-intent \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 12000,
    "currency": "xaf",
    "metadata": {
      "reservationId": "1"
    }
  }'
```

**Résultat attendu** :
```json
{
  "client_secret": "pi_...",
  "paymentIntentId": "pi_...",
  "status": "requires_payment_method"
}
```

### 9. ✅ Vérification Frontend

#### Test 1 : Vérifier que les services sont importables

```bash
cd frontend
node -e "const services = require('./src/services/PayementServices.js'); console.log('✅ Services importés')"
```

#### Test 2 : Vérifier la syntaxe

```bash
cd frontend
npm run build 2>&1 | head -20
```

**Résultat attendu** : Build réussi ou erreurs mineures uniquement

### 10. ✅ Test End-to-End (Manuel)

#### Scénario 1 : Paiement MTN

1. Démarrer le backend : `cd backend && npm start`
2. Démarrer le frontend : `cd frontend && npm start`
3. Dans le navigateur :
   - Aller sur `http://localhost:3000`
   - Faire une recherche de trajet
   - Sélectionner un trajet
   - Créer une réservation
   - Choisir MTN comme méthode de paiement
   - Entrer un numéro de téléphone (sandbox)
   - Confirmer le paiement

**Vérifier** :
- ✅ Le paiement est initié
- ✅ Une référence est générée
- ✅ Le statut est "en_attente"
- ✅ Le webhook confirme (ou vérification manuelle)

#### Scénario 2 : Paiement Stripe (si Stripe.js installé)

1. Même processus mais choisir "Carte bancaire"
2. Entrer les détails de la carte (test : `4242 4242 4242 4242`)
3. Confirmer

**Vérifier** :
- ✅ Payment Intent créé
- ✅ Client Secret retourné
- ✅ Paiement confirmé (si Stripe.js configuré)

### 11. ✅ Vérification des Webhooks

#### Test Webhook Stripe (Local avec ngrok)

```bash
# Installer ngrok si nécessaire
# https://ngrok.com/

# Démarrer ngrok
ngrok http 5000

# Copier l'URL (ex: https://abc123.ngrok.io)
# Configurer dans Stripe Dashboard → Webhooks
# URL: https://abc123.ngrok.io/api/webhooks/stripe

# Tester avec Stripe CLI
stripe listen --forward-to http://localhost:5000/api/webhooks/stripe
stripe trigger payment_intent.succeeded
```

#### Test Webhook MTN

Dans le Dashboard MTN, configurer :
- Callback URL : `https://votre-domaine.com/api/webhooks/mtn`

**Tester** avec un paiement réel en sandbox.

### 12. ✅ Vérification des Logs

```bash
# Backend doit afficher les logs
cd backend
npm start

# Vérifier dans les logs :
# - ✅ "Serveur backend sur http://localhost:5000"
# - ✅ Pas d'erreurs de connexion DB
# - ✅ Pas d'erreurs de chargement des services
```

### 13. ✅ Vérification de la Sécurité

#### Vérifier que les clés ne sont pas exposées

```bash
# Chercher les clés secrètes dans le frontend
cd frontend
grep -r "STRIPE_SECRET_KEY\|MTN_API_KEY\|AIRTEL_CLIENT_SECRET" src/

# Résultat attendu : AUCUN résultat
```

#### Vérifier que seules les clés publiques sont dans le frontend

```bash
cd frontend
grep -r "STRIPE_PUBLISHABLE_KEY" src/ .env

# Résultat attendu : Seulement la clé publique
```

## 🎯 Script de Vérification Automatique

Créer `backend/verify-setup.js` :

```javascript
require('dotenv').config();
const fs = require('fs');
const path = require('path');

console.log('🔍 Vérification de la configuration...\n');

let errors = [];
let warnings = [];

// 1. Vérifier .env
if (!fs.existsSync('.env')) {
  errors.push('❌ Fichier .env manquant');
} else {
  console.log('✅ Fichier .env existe');
}

// 2. Vérifier variables requises
const requiredVars = [
  'JWT_SECRET',
  'MTN_SUBSCRIPTION_KEY',
  'MTN_API_USER_ID',
  'MTN_API_KEY',
  'AIRTEL_CLIENT_ID',
  'AIRTEL_CLIENT_SECRET',
  'STRIPE_SECRET_KEY'
];

requiredVars.forEach(varName => {
  if (!process.env[varName]) {
    errors.push(`❌ ${varName} non configuré`);
  } else {
    console.log(`✅ ${varName} configuré`);
  }
});

// 3. Vérifier services
if (!fs.existsSync('services/paymentServices.js')) {
  errors.push('❌ services/paymentServices.js manquant');
} else {
  console.log('✅ services/paymentServices.js existe');
}

// 4. Vérifier Stripe installé
try {
  require('stripe');
  console.log('✅ Stripe SDK installé');
} catch {
  errors.push('❌ Stripe SDK non installé (npm install)');
}

// Résumé
console.log('\n' + '='.repeat(50));
if (errors.length === 0) {
  console.log('✅ Tous les vérifications sont passées !');
} else {
  console.log(`❌ ${errors.length} erreur(s) trouvée(s) :`);
  errors.forEach(err => console.log('  ' + err));
}
console.log('='.repeat(50));
```

**Exécuter** :
```bash
cd backend
node verify-setup.js
```

## 📊 Tableau de Bord de Vérification

| Composant | Status | Action Requise |
|-----------|--------|----------------|
| Base de données | ⬜ | Vérifier colonne `reference_paiement` |
| Dépendances | ⬜ | `npm install` dans backend |
| Variables d'env | ⬜ | Configurer `.env` backend |
| Services | ⬜ | Vérifier `paymentServices.js` |
| Endpoints API | ⬜ | Tester avec curl |
| Frontend | ⬜ | Vérifier build |
| Webhooks | ⬜ | Configurer dans dashboards |
| Sécurité | ⬜ | Vérifier pas de clés exposées |

## 🚨 Problèmes Courants

### Erreur "Cannot find module 'stripe'"
```bash
cd backend
npm install stripe
```

### Erreur "Column 'reference_paiement' doesn't exist"
```bash
mysql -u root -p zietabus < backend/database/20251106_add_reference_paiement.sql
```

### Erreur "MTN token expired"
- Normal, le token est automatiquement renouvelé
- Vérifier que les clés API sont correctes

### Erreur "Stripe webhook signature invalid"
- Vérifier `STRIPE_WEBHOOK_SECRET` dans `.env`
- S'assurer que le body est en raw (express.raw)

## ✅ Checklist Finale

Avant de déployer en production :

- [ ] Base de données migrée
- [ ] Toutes les dépendances installées
- [ ] Variables d'environnement configurées
- [ ] Services backend testés
- [ ] Endpoints API testés
- [ ] Frontend build réussi
- [ ] Webhooks configurés
- [ ] Tests end-to-end réussis
- [ ] Sécurité vérifiée
- [ ] Logs fonctionnels

---
**Une fois toutes les vérifications passées, votre application est prête pour le déploiement !** 🚀

