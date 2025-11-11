# ZietaBus - Application de Réservation de Billets ou tickets de Bus

Application de réservation de billets de bus avec gestion des compagnies, paiements électroniques et système d'administration.

## Fonctionnalités

### Pour les Clients
- ✅ Recherche de trajets par ville de départ/arrivée et date
- ✅ Réservation avec inscription automatique si compte inexistant
- ✅ Vérification WhatsApp/SMS pour l'envoi des tickets
- ✅ Génération de tickets QR code
- ✅ Paiement via MTN Mobile Money, Airtel Money ou Carte bancaire
- ✅ Historique des réservations
- ✅ Gestion de profil
- ✅ Notifications

### Pour les Compagnies de Bus
- ✅ Inscription et authentification
- ✅ Gestion des trajets (CRUD complet)
- ✅ Tableau de bord avec statistiques
- ✅ Gestion des véhicules et chauffeurs

### Pour le Centre Opérationnel
- ✅ Validation des inscriptions de compagnies
- ✅ Gestion des rôles (Caissière, Embarqueur, Maintenance, Chef d'agence)
- ✅ Rapports et statistiques

##  Prérequis

- Node.js (v14 ou supérieur)
- MySQL (v5.7 ou supérieur)
- npm ou yarn

## Installation

### 1. Cloner le projet

```bash
git clone <url-du-repo>
cd PJ_ZIETABUS
```

### 2. Configuration de la Base de Données

1. Créer une base de données MySQL nommée `zietabus`
2. Importer le fichier `backend/zietabus.sql` dans votre base de données
3. Configurer les identifiants dans `backend/db.js` :

```javascript
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'votre_mot_de_passe',
  database: 'zietabus',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});
```

### 3. Installation Backend

```bash
cd backend
npm install
```

### 4. Installation Frontend

```bash
cd frontend
npm install
```

### 5. Configuration des Variables d'Environnement

Créer un fichier `.env` dans le dossier `backend` :

```env
JWT_SECRET=votre_secret_jwt_ultra_securise
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=zietabus
```

Pour les APIs de paiement (à configurer selon vos clés API) :

```env
REACT_APP_MTN_SUBSCRIPTION_KEY=votre_cle_mtn
REACT_APP_MTN_API_USER_ID=votre_user_id_mtn
REACT_APP_AIRTEL_CLIENT_ID=votre_client_id_airtel
REACT_APP_AIRTEL_CLIENT_SECRET=votre_secret_airtel
REACT_APP_STRIPE_PUBLISHABLE_KEY=votre_cle_stripe
```

## Démarrage

### Backend

```bash
cd backend
npm run dev
# ou
npm start
```

Le serveur backend démarre sur `http://localhost:5000`

### Frontend

```bash
cd frontend
npm start
```

L'application frontend démarre sur `http://localhost:3000`

## 📁 Structure du Projet

```
PJ_ZIETABUS/
├── backend/
│   ├── server.js          # Serveur Express principal
│   ├── db.js              # Configuration MySQL
│   ├── package.json
│   └── database/
│       └── migrations.sql # Schéma de base de données
│
├── frontend/
│   ├── src/
│   │   ├── pages/         # Pages de l'application
│   │   ├── components/    # Composants réutilisables
│   │   ├── services/      # Services API
│   │   └── App.js         # Composant principal
│   └── package.json
│
└── README.md
```

## 🔑 Endpoints API Principaux

### Authentification
- `POST /api/auth/register-auto` - Inscription automatique
- `POST /api/auth/login` - Connexion client
- `POST /api/auth/admin-login` - Connexion admin
- `POST /api/auth/register-company` - Inscription compagnie

### Trajets
- `GET /api/trajets` - Liste des trajets
- `GET /api/search` - Recherche de trajets
- `GET /api/trips/:id` - Détails d'un trajet
- `POST /api/trips` - Créer un trajet (admin)
- `PUT /api/trips/:id` - Modifier un trajet (admin)
- `DELETE /api/trips/:id` - Supprimer un trajet (admin)

### Réservations
- `POST /api/reservations` - Créer une réservation
- `GET /api/reservations/user` - Réservations de l'utilisateur
- `GET /api/reservations/:id` - Détails d'une réservation
- `PUT /api/reservations/:id/cancel` - Annuler une réservation

### Paiements
- `POST /api/payments/initiate` - Initier un paiement
- `POST /api/payments/:id/confirm` - Confirmer un paiement

### Tickets
- `POST /api/tickets/generate` - Générer un ticket QR code
- `GET /api/tickets/:id` - Récupérer un ticket
- `POST /api/tickets/:id/report-lost` - Signaler un ticket perdu

### Admin
- `GET /api/admin/vehicles` - Liste des véhicules
- `POST /api/admin/vehicles` - Ajouter un véhicule
- `GET /api/admin/drivers` - Liste des chauffeurs
- `GET /api/admin/stats/dashboard` - Statistiques dashboard

##  Design

L'application suit les principes de design moderne inspirés d'Apple et Microsoft :
- Design épuré et minimaliste
- Responsive (mobile, tablette, desktop)
- Animations fluides
- Palette de couleurs cohérente (turquoise/cyan pour les éléments interactifs)

##  Sécurité

- Authentification JWT
- Hashage des mots de passe avec bcrypt
- Validation des données côté serveur
- Protection CORS configurée

##  Fonctionnalités Spéciales

### Inscription Automatique
Lorsqu'un utilisateur fait une réservation sans compte, le système :
1. Vérifie si le numéro existe déjà
2. Crée automatiquement un compte si nécessaire
3. Continue avec la réservation sans interruption

### Envoi de Tickets
- Vérification automatique WhatsApp
- Envoi par WhatsApp si disponible
- Envoi par SMS en fallback
- Génération de QR code unique

##  Dépannage

### Erreur de connexion MySQL
Vérifier les identifiants dans `backend/db.js`

### Erreur CORS
Vérifier que le backend est bien démarré et que le port 5000 est libre

### Erreur lors de l'installation
```bash
# Nettoyer les node_modules
rm -rf node_modules package-lock.json
npm install
```

##  Notes

- Les intégrations MTN/Airtel nécessitent des clés API valides
- Le système WhatsApp utilise une simulation (à remplacer par l'API WhatsApp Business)
- Les paiements par carte nécessitent une configuration Stripe

##  Contribution

Pour contribuer au projet :
1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

##  License

Ce projet est sous licence MIT.

##  Support

Pour toute question ou problème, contactez le support technique.

---

**Développé avec travail pour ZietaBus**

