// Route pour récupérer les villes (autocomplétion)
const express = require('express');
const pool = require('../db');
const router = express.Router();

// Villes principales du Congo
const CONGO_CITIES = [
  'Brazzaville',
  'Pointe-Noire',
  'Dolisie',
  'Nkayi',
  'Owando',
  'Ouesso',
  'Loango',
  'Madingou',
  'Sibiti',
  'Mossendjo',
  'Gamboma',
  'Impfondo',
  'Djambala',
  'Makoua',
  'Kinkala',
  'Kayes',
  'Mbinda',
  'Mpouya',
  'Lekana',
  'Bouansa'
];

// Récupérer les villes (avec recherche)
router.get('/api/cities', async (req, res) => {
  try {
    const { search = '' } = req.query;
    const searchLower = search.toLowerCase().trim();

    // Chercher dans les villes prédéfinies
    let cities = CONGO_CITIES;

    // Si recherche, filtrer
    if (searchLower) {
      cities = CONGO_CITIES.filter(city => 
        city.toLowerCase().includes(searchLower)
      );
    }

    // Aussi chercher dans les trajets existants pour des villes populaires
    if (searchLower) {
      const [trajets] = await pool.promise().query(
        `SELECT DISTINCT ville_départ as ville FROM trajet 
         WHERE ville_départ LIKE ? 
         UNION 
         SELECT DISTINCT ville_arrivée as ville FROM trajet 
         WHERE ville_arrivée LIKE ?
         LIMIT 10`,
        [`%${searchLower}%`, `%${searchLower}%`]
      );

      // Ajouter les villes des trajets (éviter les doublons)
      const trajetsCities = trajets.map(t => t.ville);
      cities = [...new Set([...cities, ...trajetsCities])].slice(0, 20);
    }

    res.json(cities.map(city => ({ name: city })));
  } catch (error) {
    console.error('Erreur récupération villes:', error);
    // En cas d'erreur, retourner les villes par défaut
    res.json(CONGO_CITIES.map(city => ({ name: city })));
  }
});

module.exports = router;

