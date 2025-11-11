// src/components/SearchForm.js - CORRIGÉ
import React, { useState, useEffect } from 'react';
import { FaMapMarkerAlt, FaCalendarAlt, FaSearch, FaArrowRight } from 'react-icons/fa';
// SUPPRIMÉ: import { getCities } from '../services/api';

function SearchForm({ onSearch }) {
  const [searchData, setSearchData] = useState({
    departure: '',
    destination: '',
    date: ''
  });
  const [cities, setCities] = useState([]);
  const [departureSuggestions, setDepartureSuggestions] = useState([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [showDepartureSuggestions, setShowDepartureSuggestions] = useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);

  const loadCities = async (search = '', type = 'all') => {
    try {
      const response = await fetch(`http://localhost:5000/api/cities?search=${encodeURIComponent(search)}`);
      const citiesData = await response.json();
      
      if (type === 'departure' || type === 'all') {
        setDepartureSuggestions(citiesData);
      }
      if (type === 'destination' || type === 'all') {
        setDestinationSuggestions(citiesData);
      }
      if (type === 'all') {
        setCities(citiesData);
      }
    } catch (error) {
      console.error('Erreur chargement villes:', error);
    }
  };

  useEffect(() => {
    // Définir la date du jour par défaut
    const today = new Date();
    setSearchData(prev => ({
      ...prev, 
      date: today.toISOString().split('T')[0]
    }));
    
    // Charger les villes au démarrage
    loadCities('', 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (field, value) => {
    setSearchData(prev => ({
      ...prev,
      [field]: value
    }));

    // Autocomplétion pour les villes
    if (field === 'departure' && value.length > 0) {
      loadCities(value, 'departure');
      setShowDepartureSuggestions(true);
    } else if (field === 'departure') {
      setShowDepartureSuggestions(false);
    }

    if (field === 'destination' && value.length > 0) {
      loadCities(value, 'destination');
      setShowDestinationSuggestions(true);
    } else if (field === 'destination') {
      setShowDestinationSuggestions(false);
    }
  };

  const selectCity = (city, field) => {
    setSearchData(prev => ({
      ...prev,
      [field]: city
    }));
    if (field === 'departure') {
      setShowDepartureSuggestions(false);
    } else {
      setShowDestinationSuggestions(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!searchData.departure || !searchData.destination) {
      alert('Veuillez remplir les villes de départ et destination');
      return;
    }

    onSearch(searchData);
  };

  return (
    <div className="search-card">
      <form onSubmit={handleSubmit} className="search-form">
        <div className="input-grid">
          <div className="input-group">
            <div className="input-icon">
              <FaMapMarkerAlt />
            </div>
            <div className="input-content">
              <label className="input-label">Ville de départ</label>
              <div className="autocomplete-wrapper">
                <input
                  type="text"
                  placeholder="Ex: Brazzaville"
                  value={searchData.departure}
                  onChange={(e) => handleInputChange('departure', e.target.value)}
                  onFocus={() => searchData.departure && setShowDepartureSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowDepartureSuggestions(false), 200)}
                  className="search-input"
                  autoComplete="off"
                />
                {showDepartureSuggestions && departureSuggestions.length > 0 && (
                  <div className="autocomplete-dropdown">
                    {departureSuggestions.slice(0, 8).map((city, index) => (
                      <div
                        key={index}
                        className="autocomplete-item"
                        onClick={() => selectCity(city.name, 'departure')}
                      >
                        <FaMapMarkerAlt className="city-icon" />
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="input-group">
            <div className="input-icon">
              <FaMapMarkerAlt />
            </div>
            <div className="input-content">
              <label className="input-label">Ville de destination</label>
              <div className="autocomplete-wrapper">
                <input
                  type="text"
                  placeholder="Ex: Pointe-Noire"
                  value={searchData.destination}
                  onChange={(e) => handleInputChange('destination', e.target.value)}
                  onFocus={() => searchData.destination && setShowDestinationSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowDestinationSuggestions(false), 200)}
                  className="search-input"
                  autoComplete="off"
                />
                {showDestinationSuggestions && destinationSuggestions.length > 0 && (
                  <div className="autocomplete-dropdown">
                    {destinationSuggestions.slice(0, 8).map((city, index) => (
                      <div
                        key={index}
                        className="autocomplete-item"
                        onClick={() => selectCity(city.name, 'destination')}
                      >
                        <FaMapMarkerAlt className="city-icon" />
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="input-group">
            <div className="input-icon">
              <FaCalendarAlt />
            </div>
            <div className="input-content">
              <label className="input-label">Date de voyage</label>
              <input
                type="date"
                value={searchData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
                className="search-input"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        </div>

        <div className="content_button">
          <button type="submit" className="search-button">
            <FaSearch className="button-icon" />
            <span>RECHERCHER</span>
            <FaArrowRight className="button-icon" />
          </button>
        </div>
      </form>
    </div>
  );
}

export default SearchForm;