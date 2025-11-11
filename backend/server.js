const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
require('dotenv').config();

const app = express();
const path = require('path');
const fs = require('fs');
const multer = require('multer');

app.use(cors());
app.use(express.json());
// Static files for uploaded assets
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));

// Connexion pool
const pool = require('./db');

// Secret JWT (à mettre dans .env en production)
const JWT_SECRET = process.env.JWT_SECRET || 'zietabus_secret_key_2024';

// Middleware d'authentification
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token d\'authentification requis' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token invalide' });
    req.user = user;
    next();
  });
};

// ============================================
// ROUTES AUTHENTIFICATION
// ============================================

// Inscription automatique pendant la réservation
app.post('/api/auth/register-auto', async (req, res) => {
  const { telephone, nom, prenom, email } = req.body;

  try {
    // Vérifier si l'utilisateur existe déjà
    const [existing] = await pool.promise().query(
      'SELECT * FROM client WHERE téléphone = ?',
      [telephone]
    );

    if (existing.length > 0) {
      return res.json({ 
        exists: true, 
        client: existing[0],
        message: 'Utilisateur déjà enregistré'
      });
    }

    // Créer un compte automatiquement
    const hashedPassword = await bcrypt.hash(telephone.substring(telephone.length - 4), 10);
    
    const [result] = await pool.promise().query(
      'INSERT INTO client (nom, prénom, téléphone, email, mot_de_passe, nbre_reservation, mode_paiement) VALUES (?, ?, ?, ?, ?, 0, ?)',
      [nom || '', prenom || '', telephone, email || '', hashedPassword, 'mtn']
    );

    const clientId = result.insertId;
    const [newClient] = await pool.promise().query(
      'SELECT * FROM client WHERE id_client = ?',
      [clientId]
    );

    const token = jwt.sign(
      { id: clientId, telephone: telephone, role: 'client' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      exists: false,
      client: newClient[0],
      token,
      message: 'Compte créé automatiquement'
    });
  } catch (error) {
    console.error('Erreur inscription auto:', error);
    res.status(500).json({ error: error.message });
  }
});

// Connexion
app.post('/api/auth/login', async (req, res) => {
  const { telephone, mot_de_passe } = req.body;

  try {
    const [users] = await pool.promise().query(
      'SELECT * FROM client WHERE téléphone = ?',
      [telephone]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Téléphone ou mot de passe incorrect' });
    }

    const user = users[0];
    const isValid = await bcrypt.compare(mot_de_passe, user.mot_de_passe);

    if (!isValid) {
      return res.status(401).json({ error: 'Téléphone ou mot de passe incorrect' });
    }

    const token = jwt.sign(
      { id: user.id_client, telephone: user.téléphone, role: 'client' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user });
  } catch (error) {
    console.error('Erreur login:', error);
    res.status(500).json({ error: error.message });
  }
});

// Inscription compagnie
// Multer storage for company logos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(uploadsDir, 'companies');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname || '');
    cb(null, `logo-${unique}${ext}`);
  }
});
const upload = multer({ storage });

app.post('/api/auth/register-company', upload.single('logo'), async (req, res) => {
  const { nom, statut_juridique, num_RCCM, adresse_siege_social, pays_ville, adminData } = req.body;
  const logoPath = req.file ? `/uploads/companies/${req.file.filename}` : null;

  try {
    // Détecter si la colonne logo_url existe
    const [cols] = await pool.promise().query("SHOW COLUMNS FROM compagnie LIKE 'logo_url'");

    let compagnieResult;
    if (cols.length > 0 && logoPath) {
      // Avec logo_url
      const [result] = await pool.promise().query(
        'INSERT INTO compagnie (nom, statut_juridique, num_RCCM, adresse_siege_social, `pays/ville`, notation, logo_url) VALUES (?, ?, ?, ?, ?, 0, ?)',
        [nom, statut_juridique, num_RCCM, adresse_siege_social, pays_ville, logoPath]
      );
      compagnieResult = result;
    } else {
      // Sans logo_url (schéma actuel), insérer les champs de base
      const [result] = await pool.promise().query(
        'INSERT INTO compagnie (nom, statut_juridique, num_RCCM, adresse_siege_social, `pays/ville`, notation) VALUES (?, ?, ?, ?, ?, 0)',
        [nom, statut_juridique, num_RCCM, adresse_siege_social, pays_ville]
      );
      compagnieResult = result;
    }

    const compagnieId = compagnieResult.insertId;

    // Créer le compte admin de la compagnie
    if (adminData) {
      const hashedPassword = await bcrypt.hash(adminData.Mot_de_passe, 10);
      await pool.promise().query(
        'INSERT INTO `compte-administrateur` (nom, prénom, Mot_de_passe, date_naissance, lieu_naissance) VALUES (?, ?, ?, ?, ?)',
        [adminData.nom, adminData.prénom, hashedPassword, adminData.date_naissance, adminData.lieu_naissance]
      );
    }

    res.json({ 
      success: true, 
      compagnieId,
      logo_url: logoPath || null,
      message: 'Compagnie enregistrée avec succès. En attente de validation.' 
    });
  } catch (error) {
    console.error('Erreur inscription compagnie:', error);
    res.status(500).json({ error: error.message });
  }
});

// Login admin
app.post('/api/auth/admin-login', async (req, res) => {
  const { telephone, mot_de_passe } = req.body;

  try {
    const [admins] = await pool.promise().query(
      'SELECT * FROM `compte-administrateur` WHERE téléphone = ? OR nom = ?',
      [telephone, telephone]
    );

    if (admins.length === 0) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    const admin = admins[0];
    const isValid = await bcrypt.compare(mot_de_passe, admin.Mot_de_passe);

    if (!isValid) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    const token = jwt.sign(
      { id: admin.Id_compte_administrateurs, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, admin });
  } catch (error) {
    console.error('Erreur admin login:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ROUTES TRAJETS
// ============================================

// Route pour enregistrer une note de trajet
app.post('/api/trips/:id/rate', (req, res) => {
    const id_trajet = req.params.id;
    const { note } = req.body;
    if (!note || note < 1 || note > 5) {
        return res.status(400).json({ error: 'Note invalide' });
    }
    pool.query(
        'INSERT INTO notes_trajets (id_trajet, note) VALUES (?, ?)',
        [id_trajet, note],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            pool.query(
                'SELECT AVG(note) AS moyenne, COUNT(*) AS nb FROM notes_trajets WHERE id_trajet = ?',
                [id_trajet],
                (err2, rows) => {
                    if (err2) return res.status(500).json({ error: err2.message });
                    res.json({
                        moyenne: parseFloat(rows[0].moyenne).toFixed(2),
                        nombre_avis: rows[0].nb
                    });
                }
            );
        }
    );
});

// API pour la recherche
app.get('/api/search', (req, res) => {
    const { departure, destination, date } = req.query;
    const query = `
        SELECT * FROM trajet
        WHERE ville_départ LIKE ? AND ville_arrivée LIKE ? AND date = ?
    `;
    pool.query(query, [`%${departure}%`, `%${destination}%`, date], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// API recherche (compatibilité POST)
app.post('/api/search', (req, res) => {
    const { departure, destination, date } = req.body || {};
    const query = `
        SELECT * FROM trajet
        WHERE ville_départ LIKE ? AND ville_arrivée LIKE ? AND date = ?
    `;
    pool.query(query, [`%${departure || ''}%`, `%${destination || ''}%`, date || '0000-00-00'], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// API pour tous les trajets populaires
app.get('/api/popular-trips', (req, res) => {
    const query = `
        SELECT * FROM trajet
        WHERE date >= CURDATE()
        ORDER BY id_trajet DESC
        LIMIT 6
    `;
    pool.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Récupérer tous les trajets
app.get('/api/trajets', (req, res) => {
    const query = `
        SELECT * FROM trajet
        ORDER BY date DESC
    `;
    pool.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Détails d'un trajet
app.get('/api/trips/:id', (req, res) => {
    const { id } = req.params;
    pool.query(
        'SELECT * FROM trajet WHERE id_trajet = ?',
        [id],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length === 0) {
                return res.status(404).json({ error: 'Trajet non trouvé' });
            }
            res.json(results[0]);
        }
    );
});

// Créer un trajet (admin)
app.post('/api/trips', authenticateToken, async (req, res) => {
    const { nom_compagnie, date, durée_totale, heure_départ, heure_arrivée, ville_départ, ville_arrivée, prix, id_compagnie, id_bus } = req.body;

    try {
        const [result] = await pool.promise().query(
            'INSERT INTO trajet (img, nom_compagnie, date, durée_totale, heure_départ, heure_arrivée, ville_départ, ville_arrivée, prix, id_compagnie, id_bus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            ['IMAGE', nom_compagnie, date, durée_totale, heure_départ, heure_arrivée, ville_départ, ville_arrivée, prix, id_compagnie, id_bus]
        );

        res.json({ success: true, id: result.insertId });
    } catch (error) {
        console.error('Erreur création trajet:', error);
        res.status(500).json({ error: error.message });
    }
});

// Modifier un trajet
app.put('/api/trips/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    
    try {
        const fields = [];
        const values = [];
        
        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updates[key]);
            }
        });
        
        if (fields.length === 0) {
            return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
        }
        
        values.push(id);
        
        await pool.promise().query(
            `UPDATE trajet SET ${fields.join(', ')} WHERE id_trajet = ?`,
            values
        );
        
        res.json({ success: true });
    } catch (error) {
        console.error('Erreur modification trajet:', error);
        res.status(500).json({ error: error.message });
    }
});

// Supprimer un trajet
app.delete('/api/trips/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    
    try {
        await pool.promise().query('DELETE FROM trajet WHERE id_trajet = ?', [id]);
        res.json({ success: true });
    } catch (error) {
        console.error('Erreur suppression trajet:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ROUTES RÉSERVATIONS
// ============================================

// Créer une réservation
app.post('/api/reservations', async (req, res) => {
    const { client_id, id_trajet, date_reservation, prix, mode_paiement, nom_passager, num_telephone, nombre_passagers } = req.body;

    try {
        // Générer un numéro de réservation unique
        const num_reservation = 'ZT' + Date.now();
        const Num_trajet = 'TR' + id_trajet;

        const [result] = await pool.promise().query(
            'INSERT INTO reservation (id_client, id_trajet, date_reservation, prix, mode_paiement, statut, nom_passager, num_telephone, statut_ticket, Num_trajet, num_reservation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [client_id, id_trajet, date_reservation, prix, mode_paiement, 'en_attente', nom_passager, num_telephone, 'non_reçu', Num_trajet, num_reservation]
        );

        res.json({ 
            success: true, 
            reservationId: result.insertId,
            num_reservation,
            Num_trajet
        });
    } catch (error) {
        console.error('Erreur création réservation:', error);
        res.status(500).json({ error: error.message });
    }
});

// Récupérer les réservations d'un utilisateur
app.get('/api/reservations/user', authenticateToken, async (req, res) => {
    const userId = req.user.id;

    try {
        const [reservations] = await pool.promise().query(
            'SELECT r.*, t.ville_départ, t.ville_arrivée, t.heure_départ, t.heure_arrivée, t.nom_compagnie FROM reservation r JOIN trajet t ON r.id_trajet = t.id_trajet WHERE r.id_client = ? ORDER BY r.date_reservation DESC',
            [userId]
        );

        res.json(reservations);
    } catch (error) {
        console.error('Erreur récupération réservations:', error);
        res.status(500).json({ error: error.message });
    }
});

// Récupérer une réservation
app.get('/api/reservations/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        const [reservations] = await pool.promise().query(
            'SELECT r.*, t.* FROM reservation r JOIN trajet t ON r.id_trajet = t.id_trajet WHERE r.Id_reservation = ?',
            [id]
        );

        if (reservations.length === 0) {
            return res.status(404).json({ error: 'Réservation non trouvée' });
        }

        res.json(reservations[0]);
    } catch (error) {
        console.error('Erreur récupération réservation:', error);
        res.status(500).json({ error: error.message });
    }
});

// Annuler une réservation
app.put('/api/reservations/:id/cancel', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        await pool.promise().query(
            'UPDATE reservation SET statut = ? WHERE Id_reservation = ?',
            ['annulée', id]
        );

        res.json({ success: true });
    } catch (error) {
        console.error('Erreur annulation réservation:', error);
        res.status(500).json({ error: error.message });
    }
});

// Toutes les réservations (admin)
app.get('/api/admin/reservations', authenticateToken, async (req, res) => {
    try {
        const [reservations] = await pool.promise().query(
            'SELECT r.*, t.ville_départ, t.ville_arrivée, c.nom, c.prénom FROM reservation r JOIN trajet t ON r.id_trajet = t.id_trajet LEFT JOIN client c ON r.id_client = c.id_client ORDER BY r.date_reservation DESC'
        );

        res.json(reservations);
    } catch (error) {
        console.error('Erreur récupération réservations admin:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ROUTES PAIEMENTS
// ============================================

const paymentServices = require('./services/paymentServices');

// Initier un paiement
app.post('/api/payments/initiate', async (req, res) => {
    const { reservationId, amount, method, phoneNumber, cardInfo } = req.body;

    try {
        if (!reservationId || !amount || !method) {
            return res.status(400).json({ error: 'Données manquantes' });
        }

        // Générer une référence unique
        const reference = `ZT${Date.now()}${Math.random().toString(36).substr(2, 9)}`;

        // Enregistrer le paiement en base
        const [result] = await pool.promise().query(
            'INSERT INTO paiement (id_reservation, montant, mode_paiement, statut, date, reference_paiement) VALUES (?, ?, ?, ?, CURDATE(), ?)',
            [reservationId, amount, method, 'en_attente', reference]
        );

        const paymentId = result.insertId;
        let paymentResult = null;

        // Initier le paiement selon la méthode
        if (method === 'mtn' && phoneNumber) {
            try {
                paymentResult = await paymentServices.initiateMTNPayment({
                    amount,
                    phoneNumber,
                    currency: 'XAF',
                    reference,
                    externalId: `reservation_${reservationId}`
                });
            } catch (error) {
                console.error('Erreur MTN:', error);
                await pool.promise().query(
                    'UPDATE paiement SET statut = ? WHERE id_paiement = ?',
                    ['echec', paymentId]
                );
                return res.status(500).json({ error: error.message });
            }
        } else if (method === 'airtel' && phoneNumber) {
            try {
                paymentResult = await paymentServices.initiateAirtelPayment({
                    amount,
                    phoneNumber,
                    currency: 'XAF',
                    reference
                });
            } catch (error) {
                console.error('Erreur Airtel:', error);
                await pool.promise().query(
                    'UPDATE paiement SET statut = ? WHERE id_paiement = ?',
                    ['echec', paymentId]
                );
                return res.status(500).json({ error: error.message });
            }
        } else if (method === 'card') {
            // Pour Stripe, on crée juste le Payment Intent
            // Le frontend gérera la confirmation
            try {
                paymentResult = await paymentServices.createStripePaymentIntent({
                    amount,
                    currency: 'xaf',
                    metadata: {
                        reservationId: reservationId.toString(),
                        reference: reference
                    }
                });
            } catch (error) {
                console.error('Erreur Stripe:', error);
                await pool.promise().query(
                    'UPDATE paiement SET statut = ? WHERE id_paiement = ?',
                    ['echec', paymentId]
                );
                return res.status(500).json({ error: error.message });
            }
        }

        res.json({ 
            success: true, 
            paymentId: paymentId,
            reference: reference,
            ...paymentResult,
            message: 'Paiement initié'
        });
    } catch (error) {
        console.error('Erreur initiation paiement:', error);
        res.status(500).json({ error: error.message });
    }
});

// Vérifier le statut d'un paiement
app.get('/api/payments/:id/status', async (req, res) => {
    const { id } = req.params;

    try {
        const [payments] = await pool.promise().query(
            'SELECT * FROM paiement WHERE id_paiement = ?',
            [id]
        );

        if (payments.length === 0) {
            return res.status(404).json({ error: 'Paiement non trouvé' });
        }

        const payment = payments[0];

        // Vérifier le statut avec le provider si en attente
        if (payment.statut === 'en_attente' && payment.reference_paiement) {
            let statusResult = null;
            
            if (payment.mode_paiement === 'mtn') {
                try {
                    statusResult = await paymentServices.checkMTNPaymentStatus(payment.reference_paiement);
                    if (statusResult.status === 'SUCCESSFUL') {
                        await pool.promise().query(
                            'UPDATE paiement SET statut = ? WHERE id_paiement = ?',
                            ['confirme', id]
                        );
                        payment.statut = 'confirme';
                    } else if (statusResult.status === 'FAILED') {
                        await pool.promise().query(
                            'UPDATE paiement SET statut = ? WHERE id_paiement = ?',
                            ['echec', id]
                        );
                        payment.statut = 'echec';
                    }
                } catch (error) {
                    console.error('Erreur vérification MTN:', error);
                }
            } else if (payment.mode_paiement === 'card') {
                // Pour Stripe, le webhook gère la mise à jour
            }
        }

        res.json(payment);
    } catch (error) {
        console.error('Erreur vérification paiement:', error);
        res.status(500).json({ error: error.message });
    }
});

// Confirmer un paiement (manuel ou callback)
app.post('/api/payments/:id/confirm', async (req, res) => {
    const { id } = req.params;
    const { transactionId, reference, status } = req.body;

    try {
        const paymentStatus = status || 'confirme';
        
        // Mettre à jour le statut du paiement
        await pool.promise().query(
            'UPDATE paiement SET statut = ?, reference_paiement = ? WHERE id_paiement = ?',
            [paymentStatus, reference || transactionId || 'N/A', id]
        );

        // Mettre à jour le statut de la réservation si confirmé
        if (paymentStatus === 'confirme') {
            const [payment] = await pool.promise().query(
                'SELECT id_reservation FROM paiement WHERE id_paiement = ?',
                [id]
            );

            if (payment.length > 0) {
                await pool.promise().query(
                    'UPDATE reservation SET statut = ? WHERE Id_reservation = ?',
                    ['confirmee', payment[0].id_reservation]
                );
            }
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Erreur confirmation paiement:', error);
        res.status(500).json({ error: error.message });
    }
});

// Créer un Payment Intent Stripe
app.post('/api/payments/create-intent', authenticateToken, async (req, res) => {
    try {
        const { amount, currency = 'xaf', metadata = {} } = req.body;

        if (!amount) {
            return res.status(400).json({ error: 'Montant requis' });
        }

        const paymentResult = await paymentServices.createStripePaymentIntent({
            amount,
            currency,
            metadata
        });

        res.json({
            client_secret: paymentResult.clientSecret,
            paymentIntentId: paymentResult.paymentIntentId,
            status: paymentResult.status
        });
    } catch (error) {
        console.error('Erreur création intent Stripe:', error);
        res.status(500).json({ error: error.message });
    }
});

// Webhook Stripe
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];

    try {
        const event = paymentServices.verifyStripeWebhook(req.body, sig);

        // Gérer les événements Stripe
        if (event.type === 'payment_intent.succeeded') {
            const paymentIntent = event.data.object;
            const reservationId = paymentIntent.metadata?.reservationId;
            const reference = paymentIntent.metadata?.reference;

            if (reservationId) {
                // Trouver le paiement par référence
                const [payments] = await pool.promise().query(
                    'SELECT * FROM paiement WHERE reference_paiement = ?',
                    [reference]
                );

                if (payments.length > 0) {
                    await pool.promise().query(
                        'UPDATE paiement SET statut = ?, reference_paiement = ? WHERE id_paiement = ?',
                        ['confirme', paymentIntent.id, payments[0].id_paiement]
                    );

                    await pool.promise().query(
                        'UPDATE reservation SET statut = ? WHERE Id_reservation = ?',
                        ['confirmee', reservationId]
                    );
                }
            }
        }

        res.json({ received: true });
    } catch (error) {
        console.error('Erreur webhook Stripe:', error);
        res.status(400).json({ error: error.message });
    }
});

// Webhook MTN (callback)
app.post('/api/webhooks/mtn', async (req, res) => {
    try {
        const { externalId, status, financialTransactionId } = req.body;

        if (status === 'SUCCESSFUL' && externalId) {
            // Extraire l'ID de réservation de externalId (format: reservation_123)
            const reservationId = externalId.replace('reservation_', '');
            
            // Trouver le paiement
            const [payments] = await pool.promise().query(
                'SELECT * FROM paiement WHERE id_reservation = ? AND mode_paiement = ? ORDER BY id_paiement DESC LIMIT 1',
                [reservationId, 'mtn']
            );

            if (payments.length > 0) {
                await pool.promise().query(
                    'UPDATE paiement SET statut = ?, reference_paiement = ? WHERE id_paiement = ?',
                    ['confirme', financialTransactionId, payments[0].id_paiement]
                );

                await pool.promise().query(
                    'UPDATE reservation SET statut = ? WHERE Id_reservation = ?',
                    ['confirmee', reservationId]
                );
            }
        }

        res.json({ received: true });
    } catch (error) {
        console.error('Erreur webhook MTN:', error);
        res.status(400).json({ error: error.message });
    }
});

// ============================================
// ROUTES TICKETS QR CODE
// ============================================

// Générer un ticket QR code
app.post('/api/tickets/generate', async (req, res) => {
    const { reservationId, numero_siege } = req.body;

    try {
        // Récupérer les infos de la réservation
        const [reservations] = await pool.promise().query(
            'SELECT r.*, t.* FROM reservation r JOIN trajet t ON r.id_trajet = t.id_trajet WHERE r.Id_reservation = ?',
            [reservationId]
        );

        if (reservations.length === 0) {
            return res.status(404).json({ error: 'Réservation non trouvée' });
        }

        const reservation = reservations[0];
        
        // Créer le contenu du QR code
        const qrData = JSON.stringify({
            reservationId: reservation.Id_reservation,
            num_reservation: reservation.num_reservation,
            num_trajet: reservation.Num_trajet,
            date: reservation.date_reservation,
            passager: reservation.nom_passager
        });

        // Générer le QR code
        const qrCodeDataURL = await QRCode.toDataURL(qrData);

        // Enregistrer le ticket
        const [result] = await pool.promise().query(
            'INSERT INTO tickets (reservation_id, code_qr, numero_siege, statut) VALUES (?, ?, ?, ?)',
            [reservationId, qrCodeDataURL, numero_siege || '', 'valide']
        );

        // Mettre à jour le statut de la réservation
        await pool.promise().query(
            'UPDATE reservation SET statut_ticket = ? WHERE Id_reservation = ?',
            ['reçu', reservationId]
        );

        res.json({
            success: true,
            ticketId: result.insertId,
            qrCode: qrCodeDataURL,
            reservation: reservation
        });
    } catch (error) {
        console.error('Erreur génération ticket:', error);
        res.status(500).json({ error: error.message });
    }
});

// Récupérer un ticket
app.get('/api/tickets/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        const [tickets] = await pool.promise().query(
            'SELECT t.*, r.*, tr.* FROM tickets t JOIN reservation r ON t.reservation_id = r.Id_reservation JOIN trajet tr ON r.id_trajet = tr.id_trajet WHERE t.id = ?',
            [id]
        );

        if (tickets.length === 0) {
            return res.status(404).json({ error: 'Ticket non trouvé' });
        }

        res.json(tickets[0]);
    } catch (error) {
        console.error('Erreur récupération ticket:', error);
        res.status(500).json({ error: error.message });
    }
});

// Signaler un ticket perdu
app.post('/api/tickets/:id/report-lost', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        // Marquer le ticket comme perdu/annulé
        await pool.promise().query(
            'UPDATE tickets SET statut = ? WHERE id = ?',
            ['annule', id]
        );

        // Générer un nouveau ticket
        const [ticket] = await pool.promise().query(
            'SELECT reservation_id, numero_siege FROM tickets WHERE id = ?',
            [id]
        );

        if (ticket.length > 0) {
            // Générer un nouveau QR code
            const qrData = JSON.stringify({
                ticketId: id,
                replacement: true,
                timestamp: Date.now()
            });

            const qrCodeDataURL = await QRCode.toDataURL(qrData);

            await pool.promise().query(
                'INSERT INTO tickets (reservation_id, code_qr, numero_siege, statut) VALUES (?, ?, ?, ?)',
                [ticket[0].reservation_id, qrCodeDataURL, ticket[0].numero_siege, 'valide']
            );
        }

        res.json({ success: true, message: 'Nouveau ticket généré' });
    } catch (error) {
        console.error('Erreur signalement ticket perdu:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ROUTES PROFIL UTILISATEUR
// ============================================

// Récupérer le profil
app.get('/api/profile', authenticateToken, async (req, res) => {
    const userId = req.user.id;

    try {
        const [users] = await pool.promise().query(
            'SELECT * FROM client WHERE id_client = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        res.json(users[0]);
    } catch (error) {
        console.error('Erreur récupération profil:', error);
        res.status(500).json({ error: error.message });
    }
});

// Mettre à jour le profil
app.put('/api/profile', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const updates = req.body;

    try {
        const fields = [];
        const values = [];

        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined && key !== 'id_client') {
                fields.push(`${key} = ?`);
                values.push(updates[key]);
            }
        });

        if (fields.length === 0) {
            return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
        }

        values.push(userId);

        await pool.promise().query(
            `UPDATE client SET ${fields.join(', ')} WHERE id_client = ?`,
            values
        );

        res.json({ success: true });
    } catch (error) {
        console.error('Erreur mise à jour profil:', error);
        res.status(500).json({ error: error.message });
    }
});

// Statistiques utilisateur
app.get('/api/profile/stats', authenticateToken, async (req, res) => {
    const userId = req.user.id;

    try {
        const [stats] = await pool.promise().query(
            'SELECT COUNT(*) as total_reservations, SUM(prix) as total_depense FROM reservation WHERE id_client = ?',
            [userId]
        );

        res.json(stats[0]);
    } catch (error) {
        console.error('Erreur récupération stats:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ROUTES NOTIFICATIONS
// ============================================

app.get('/api/notifications', authenticateToken, async (req, res) => {
    // Pour l'instant, retourner des notifications vides
    // À implémenter avec une table notifications
    res.json([]);
});

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    res.json({ success: true });
});

// ============================================
// ROUTES ADMIN - VÉHICULES
// ============================================

app.get('/api/admin/vehicles', authenticateToken, async (req, res) => {
    try {
        const [vehicles] = await pool.promise().query('SELECT * FROM bus');
        res.json(vehicles);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/vehicles', authenticateToken, async (req, res) => {
    const { immatriculation, modèle, capacité, statut, chauffeur_assigné, id_compagnie } = req.body;

    try {
        const [result] = await pool.promise().query(
            'INSERT INTO bus (immatriculation, modèle, capacité, statut, `chauffeur-assigné`, `id-compagnie`) VALUES (?, ?, ?, ?, ?, ?)',
            [immatriculation, modèle, capacité, statut, chauffeur_assigné, id_compagnie]
        );

        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/vehicles/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    try {
        const fields = [];
        const values = [];

        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined) {
                fields.push(`\`${key}\` = ?`);
                values.push(updates[key]);
            }
        });

        values.push(id);

        await pool.promise().query(
            `UPDATE bus SET ${fields.join(', ')} WHERE Id_bus = ?`,
            values
        );

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/admin/vehicles/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        await pool.promise().query('DELETE FROM bus WHERE Id_bus = ?', [id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ROUTES ADMIN - CHAUFFEURS
// ============================================

app.get('/api/admin/drivers', authenticateToken, async (req, res) => {
    try {
        const [drivers] = await pool.promise().query('SELECT * FROM chauffeur');
        res.json(drivers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/drivers', authenticateToken, async (req, res) => {
    const { nom, prenom } = req.body;

    try {
        const [result] = await pool.promise().query(
            'INSERT INTO chauffeur (nom, prenom) VALUES (?, ?)',
            [nom, prenom]
        );

        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/drivers/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { nom, prenom } = req.body;

    try {
        await pool.promise().query(
            'UPDATE chauffeur SET nom = ?, prenom = ? WHERE Id_chauffeur = ?',
            [nom, prenom, id]
        );

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ROUTES ADMIN - STATISTIQUES
// ============================================

app.get('/api/admin/stats/dashboard', authenticateToken, async (req, res) => {
    try {
        const [reservationsToday] = await pool.promise().query(
            'SELECT COUNT(*) as count FROM reservation WHERE DATE(date_reservation) = CURDATE()'
        );

        const [revenueToday] = await pool.promise().query(
            'SELECT SUM(prix) as revenue FROM reservation WHERE DATE(date_reservation) = CURDATE() AND statut = "confirmee"'
        );

        const [totalReservations] = await pool.promise().query(
            'SELECT COUNT(*) as count FROM reservation'
        );

        res.json({
            reservationsToday: reservationsToday[0].count,
            revenueToday: revenueToday[0].revenue || 0,
            totalReservations: totalReservations[0].count
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// VÉRIFICATION WHATSAPP (simulation)
// ============================================

app.post('/api/check-whatsapp', async (req, res) => {
    const { telephone } = req.body;
    
    // Simulation - En production, utiliser l'API WhatsApp Business
    // Pour l'instant, on considère que tous les numéros ont WhatsApp
    const hasWhatsApp = telephone.startsWith('+242') || telephone.startsWith('242');
    
    res.json({ hasWhatsApp });
});

// ============================================
// ROUTES SUPPLÉMENTAIRES ATTENDUES PAR LE FRONTEND
// ============================================

// Auth: register (simple) et logout (no-op)
app.post('/api/auth/register', async (req, res) => {
    try {
        const { nom = '', prenom = '', telephone, email = '', mot_de_passe } = req.body || {};
        if (!telephone || !mot_de_passe) {
            return res.status(400).json({ error: 'Téléphone et mot de passe requis' });
        }
        const [existing] = await pool.promise().query(
            'SELECT id_client FROM client WHERE téléphone = ?',
            [telephone]
        );
        if (existing.length > 0) {
            return res.status(409).json({ error: 'Téléphone déjà utilisé' });
        }
        const hashed = await bcrypt.hash(mot_de_passe, 10);
        const [result] = await pool.promise().query(
            'INSERT INTO client (nom, prénom, téléphone, email, mot_de_passe, nbre_reservation, mode_paiement) VALUES (?, ?, ?, ?, ?, 0, ?)',
            [nom, prenom, telephone, email, hashed, 'mtn']
        );
        const token = jwt.sign({ id: result.insertId, telephone, role: 'client' }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id_client: result.insertId, nom, prénom: prenom, téléphone: telephone, email } });
    } catch (e) {
        console.error('Erreur register:', e);
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
    // Invalidation côté client uniquement dans ce projet
    res.json({ success: true });
});

// Admin: statistiques quotidiennes (stub utile pour le frontend)
app.get('/api/admin/stats/daily', authenticateToken, async (req, res) => {
    try {
        const [byHour] = await pool.promise().query(
            'SELECT HOUR(date_reservation) h, COUNT(*) c FROM reservation WHERE DATE(date_reservation)=CURDATE() GROUP BY HOUR(date_reservation) ORDER BY h'
        );
        res.json({
            byHour,
        });
    } catch (error) {
        console.error('Erreur stats daily:', error);
        res.status(500).json({ error: error.message });
    }
});

// Admin: rapports (stubs)
app.post('/api/admin/reports/generate', authenticateToken, async (req, res) => {
    try {
        const generatedAt = new Date().toISOString();
        res.json({ success: true, reportId: `rpt_${Date.now()}`, generatedAt });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/admin/reports/history', authenticateToken, async (req, res) => {
    res.json([]);
});

// Paiements: Stripe intent (stub)
app.post('/api/payments/create-intent', authenticateToken, async (req, res) => {
    try {
        const { amount, currency = 'xaf' } = req.body || {};
        if (!amount) return res.status(400).json({ error: 'Montant requis' });
        // Stub: retourner un faux client_secret
        res.json({ client_secret: `pi_${Date.now()}_secret_mock_${amount}_${currency}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Démarrer le serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Serveur backend sur http://localhost:${PORT}`);
});
