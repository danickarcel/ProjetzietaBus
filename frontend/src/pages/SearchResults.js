import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaFilter, FaSort } from 'react-icons/fa';
import TripCard from '../components/TripCards.js';

function SearchResults({ criteria, onBack, onSelectTrip }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    company: '',
    maxPrice: '',
    sortBy: 'price'
  });

  useEffect(() => {
    const performSearch = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          departure: criteria.departure || criteria.ville_depart || '',
          destination: criteria.destination || criteria.ville_arrivee || '',
          date: criteria.date || ''
        });
        const response = await fetch(`http://localhost:5000/api/search?${params.toString()}`);
        let searchResults = await response.json();
        // Sécuriser : toujours un tableau
        if (!Array.isArray(searchResults)) searchResults = [];
        setResults(searchResults);
      } catch (error) {
        console.error('Erreur recherche:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };
    performSearch();
  }, [criteria]);

  const filteredResults = results.filter(trip => {
    // Filtre par compagnie
    if (filters.company && !trip.nom_compagnie.toLowerCase().includes(filters.company.toLowerCase())) {
      return false;
    }
    // Filtre par prix max
    if (filters.maxPrice && trip.prix > parseInt(filters.maxPrice)) {
      return false;
    }
    return true;
  }).sort((a, b) => {
    // Tri
    switch (filters.sortBy) {
      case 'price': 
        return a.prix - b.prix;
      case 'duration': 
        return a.durée_totale.localeCompare(b.durée_totale);
      case 'departure': 
        return a.heure_départ.localeCompare(b.heure_départ);
      default: 
        return 0;
    }
  });

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <div className="search-results-page">
        <div className="loading-full">Recherche en cours...</div>
      </div>
    );
  }

  return (
    <div className="search-results-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Résultats de recherche</h2>
        <p>
          {criteria.departure} → {criteria.destination} 
          {criteria.date && ` • ${new Date(criteria.date).toLocaleDateString('fr-FR')}`}
        </p>
      </header>

      {/* Filtres avancés */}
      <br/>
      <div className="filters-section">
        <h3><FaFilter /> Filtres</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label>Compagnie:</label>
            <input
              type="text"
              placeholder="Filtrer par compagnie"
              value={filters.company}
              onChange={(e) => handleFilterChange('company', e.target.value)}
            />
          </div>
          
          <div className="filter-group">
            <label>Prix max (FCFA):</label>
            <input
              type="number"
              placeholder="Prix maximum"
              value={filters.maxPrice}
              onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
            />
          </div>
          
          <div className="filter-group">
            <label><FaSort /> Trier par:</label>
            <select 
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            >
              <option value="price">Prix croissant</option>
              <option value="duration">Durée</option>
              <option value="departure">Heure de départ</option>
            </select>
          </div>
        </div>
      </div>

      {/* Résultats */}
      <div className="results-section">
        <div className="results-info">
          <span className="results-count">
            {filteredResults.length} trajet(s) trouvé(s)
          </span>
          <span className="results-filters">
            {filters.company && `Compagnie: ${filters.company} • `}
            {filters.maxPrice && `Prix max: ${filters.maxPrice} FCFA`}
          </span>
        </div>
        <br/>
        
        <div className="results-grid">
          {filteredResults.length > 0 ? (
            filteredResults.map(trip => (
              <TripCard 
                key={trip.id_trajet} 
                trip={{
                  id: trip.id_trajet,
                  company: trip.nom_compagnie,
                  price: trip.prix.toLocaleString() + ' FCFA',
                  duration: trip.durée_totale,
                  departureTime: trip.heure_départ,
                  arrivalTime: trip.heure_arrivée,
                  departureCity: trip.ville_départ,
                  arrivalCity: trip.ville_arrivée,
                  rating: trip.rating,
                  seats: trip.seats_available
                }}
                onSelect={() => onSelectTrip({
                  id: trip.id_trajet,
                  company: trip.nom_compagnie,
                  price: trip.prix.toLocaleString() + ' FCFA',
                  duration: trip.durée_totale,
                  departureTime: trip.heure_départ,
                  arrivalTime: trip.heure_arrivée,
                  departureCity: trip.ville_départ,
                  arrivalCity: trip.ville_arrivée,
                  rating: trip.rating,
                  seats: trip.seats_available
                })}
              />
            ))
          ) : (
            <div className="no-results">
              <h3>Aucun trajet trouvé</h3>
              <p>Essayez de modifier vos critères de recherche ou vos filtres</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SearchResults;