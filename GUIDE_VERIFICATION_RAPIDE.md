# ⚡ Guide de Vérification Rapide

## 🚀 Vérification Automatique (1 minute)

```bash
cd backend
node verify-setup.js
```

Ce script vérifie automatiquement :
- ✅ Fichiers nécessaires
- ✅ Variables d'environnement
- ✅ Dépendances installées
- ✅ Syntaxe des fichiers
- ✅ Structure de la base de données

## 📝 Actions Immédiates Requises

### 1. Installer Stripe SDK

```bash
cd backend
npm install
```

### 2. Créer le fichier .env

```bash
cd backend
# Créer le fichier .env
notepad .env  # Windows
# ou
nano .env     # Linux/Mac
```

**Contenu minimal pour démarrer** :

```env
# JWT
JWT_SECRET=votre_secret_jwt_ultra_securise

# MTN (Sandbox pour tester)
MTN_BASE_URL=https://sandbox.momodeveloper.mtn.com
MTN_SUBSCRIPTION_KEY=votre_cle_mtn
MTN_API_USER_ID=votre_user_id_mtn
MTN_API_KEY=votre_api_key_mtn
MTN_ENVIRONMENT=sandbox
MTN_CALLBACK_HOST=http://localhost:5000

# Airtel (Sandbox pour tester)
AIRTEL_BASE_URL=https://openapiuat.airtel.africa
AIRTEL_CLIENT_ID=votre_client_id_airtel
AIRTEL_CLIENT_SECRET=votre_client_secret_airtel
AIRTEL_ENVIRONMENT=production
AIRTEL_COUNTRY=CG
AIRTEL_CURRENCY=XAF

# Stripe (Test mode pour tester)
STRIPE_SECRET_KEY=sk_test_votre_cle_test_stripe
STRIPE_WEBHOOK_SECRET=whsec_votre_webhook_secret
STRIPE_CURRENCY=xaf
```

### 3. Appliquer la Migration SQL

```bash
mysql -u root -p zietabus < backend/database/20251106_add_reference_paiement.sql
```

## ✅ Vérification Manuelle Rapide

### Test 1 : Backend démarre

```bash
cd backend
npm start
```

**Résultat attendu** : `Serveur backend sur http://localhost:5000`

### Test 2 : Endpoint répond

```bash
curl http://localhost:5000/api/trajets
```

**Résultat attendu** : `[]` ou liste JSON

### Test 3 : Services chargent

```bash
cd backend
node -e "require('./services/paymentServices'); console.log('✅ OK')"
```

**Résultat attendu** : `✅ OK`

## 📊 Checklist Visuelle

| Étape | Commande | Status |
|-------|----------|--------|
| 1. Installer dépendances | `cd backend && npm install` | ⬜ |
| 2. Créer .env | Voir ci-dessus | ⬜ |
| 3. Migration SQL | `mysql ... < migration.sql` | ⬜ |
| 4. Vérifier | `node verify-setup.js` | ⬜ |
| 5. Tester backend | `npm start` | ⬜ |

## 🎯 Résultat Attendu

Après avoir suivi les étapes, `verify-setup.js` devrait afficher :

```
✅ Toutes les vérifications critiques sont passées !
```

## 📚 Documentation Complète

Pour plus de détails, voir :
- `VERIFICATION_COMPLETE.md` - Guide complet de vérification
- `CONFIGURATION_PAIEMENTS.md` - Configuration détaillée

---
**Temps estimé** : 5-10 minutes pour la configuration initiale

