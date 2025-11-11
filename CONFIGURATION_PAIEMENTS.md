# 💳 Guide de Configuration des Paiements - ZietaBus

Ce guide explique comment configurer les intégrations de paiement pour le déploiement en production.

## 📋 Prérequis

1. **Comptes créés** :
   - Compte MTN Mobile Money Developer
   - Compte Airtel Money Developer
   - Compte Stripe (pour les cartes bancaires)

2. **Clés API obtenues** :
   - MTN : Subscription Key, API User ID, API Key
   - Airtel : Client ID, Client Secret
   - Stripe : Secret Key, Publishable Key, Webhook Secret

## 🔧 Configuration Backend

### 1. Créer/Mettre à jour le fichier `.env` dans `backend/`

```env
# JWT et Base de données
JWT_SECRET=votre_secret_jwt_ultra_securise
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=zietabus

# MTN Mobile Money
MTN_BASE_URL=https://api.momodeveloper.mtn.com
MTN_SUBSCRIPTION_KEY=votre_subscription_key_mtn
MTN_API_USER_ID=votre_api_user_id_mtn
MTN_API_KEY=votre_api_key_mtn
MTN_ENVIRONMENT=mtncongo
MTN_CALLBACK_HOST=https://api.zietabus.com

# Airtel Money
AIRTEL_BASE_URL=https://openapi.airtel.africa
AIRTEL_CLIENT_ID=votre_client_id_airtel
AIRTEL_CLIENT_SECRET=votre_client_secret_airtel
AIRTEL_ENVIRONMENT=production
AIRTEL_COUNTRY=CG
AIRTEL_CURRENCY=XAF

# Stripe
STRIPE_SECRET_KEY=sk_live_votre_cle_secrete_stripe
STRIPE_WEBHOOK_SECRET=whsec_votre_webhook_secret_stripe
STRIPE_CURRENCY=xaf
```

### 2. Mettre à jour la base de données

Ajouter la colonne `reference_paiement` à la table `paiement` si elle n'existe pas :

```sql
ALTER TABLE `paiement` 
ADD COLUMN `reference_paiement` VARCHAR(255) NULL AFTER `statut`;
```

### 3. Installer les dépendances

```bash
cd backend
npm install
```

## 🌐 Configuration Frontend

### Créer/Mettre à jour le fichier `.env` dans `frontend/`

```env
REACT_APP_API_BASE_URL=http://localhost:5000

# Stripe (clé publique uniquement)
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_live_votre_cle_publique_stripe
```

**Note** : Les clés MTN et Airtel ne doivent PAS être dans le frontend pour des raisons de sécurité. Tous les appels passent par le backend.

## 🔗 Configuration des Webhooks

### Webhook Stripe

1. Aller dans le Dashboard Stripe → Developers → Webhooks
2. Ajouter un endpoint : `https://api.zietabus.com/api/webhooks/stripe`
3. Sélectionner les événements :
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Copier le **Webhook Signing Secret** dans `.env` → `STRIPE_WEBHOOK_SECRET`

### Webhook MTN

1. Dans le Dashboard MTN Developer, configurer le callback URL :
   - URL : `https://api.zietabus.com/api/webhooks/mtn`
2. Le callback sera automatiquement appelé lors des changements de statut

### Webhook Airtel

1. Configurer dans le Dashboard Airtel :
   - URL : `https://api.zietabus.com/api/webhooks/airtel`
   - (Si nécessaire selon la documentation Airtel)

## 🧪 Test en Mode Sandbox

Pour tester avant la production :

### MTN Sandbox

```env
MTN_BASE_URL=https://sandbox.momodeveloper.mtn.com
MTN_ENVIRONMENT=sandbox
```

### Stripe Test Mode

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
```

## 🚀 Déploiement Production

### 1. Variables d'environnement

Assurez-vous que toutes les variables d'environnement sont configurées avec les **clés de production**.

### 2. URLs de production

- Backend : `https://api.zietabus.com`
- Frontend : `https://www.zietabus.com`

### 3. Webhooks

Configurez les webhooks avec les URLs de production dans les dashboards respectifs.

### 4. Sécurité

- ✅ Ne jamais exposer les clés secrètes dans le frontend
- ✅ Utiliser HTTPS pour tous les webhooks
- ✅ Vérifier les signatures des webhooks
- ✅ Limiter les accès aux endpoints de webhook

## 📱 Utilisation dans le Frontend

### Exemple : Paiement MTN/Airtel

```javascript
import { processPayment, checkPaymentStatus } from './services/PayementServices';

// Initier le paiement
const result = await processPayment('mtn', {
  reservationId: 123,
  amount: 12000,
  phoneNumber: '242061234567'
});

// Vérifier le statut (polling)
const checkStatus = async () => {
  const status = await checkPaymentStatus(result.paymentId);
  if (status.statut === 'confirme') {
    // Paiement confirmé
  }
};
```

### Exemple : Paiement Stripe

```javascript
import { loadStripe } from '@stripe/stripe-js';
import { processPayment } from './services/PayementServices';

// Initier le paiement
const result = await processPayment('card', {
  reservationId: 123,
  amount: 12000
});

// Confirmer avec Stripe.js
const stripe = await loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);
const { error } = await stripe.confirmCardPayment(result.clientSecret, {
  payment_method: {
    card: cardElement,
    billing_details: {
      name: 'Nom du client'
    }
  }
});
```

## 🔍 Vérification

### Tester MTN

```bash
# Vérifier que le token est obtenu
curl -X POST https://api.zietabus.com/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "reservationId": 1,
    "amount": 1000,
    "method": "mtn",
    "phoneNumber": "242061234567"
  }'
```

### Tester Stripe

```bash
# Créer un Payment Intent
curl -X POST https://api.zietabus.com/api/payments/create-intent \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 12000,
    "currency": "xaf",
    "metadata": {
      "reservationId": "123"
    }
  }'
```

## ⚠️ Dépannage

### Erreur "MTN token expired"
- Le token est automatiquement renouvelé
- Vérifier que les clés API sont correctes

### Erreur "Stripe webhook signature invalid"
- Vérifier que `STRIPE_WEBHOOK_SECRET` est correct
- S'assurer que le body est en raw (express.raw)

### Paiements non confirmés
- Vérifier que les webhooks sont correctement configurés
- Vérifier les logs du serveur
- Utiliser le polling avec `/api/payments/:id/status` en fallback

## 📞 Support

Pour toute question :
- Documentation MTN : https://momodeveloper.mtn.com/
- Documentation Airtel : https://developer.airtel.africa/
- Documentation Stripe : https://stripe.com/docs

---
**Dernière mise à jour** : Intégration complète des APIs de paiement

