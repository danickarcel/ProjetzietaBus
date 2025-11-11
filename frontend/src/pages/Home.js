import React, { useState, useEffect } from 'react';
import Header from '../components/Hearder.js';
import SearchForm from '../components/SearchForms.js';
import TripCard from '../components/TripCards.js';
import Navigation from '../components/Navigations.js';

function Home({ onSearch, onNavigate, notificationCount = 0 }) { // AJOUTER notificationCount AVEC VALEUR PAR DÉFAUT 0 juste pour initialisé
  const [popularTrips, setPopularTrips] = useState([]);

  // Récupérer dynamiquement les trajets depuis l'API backend
  useEffect(() => {
    fetch('http://localhost:5000/api/trajets')
      .then(res => res.json())
      .then(data => setPopularTrips(data))
      .catch(err => {
        console.error('Erreur lors du chargement des trajets :', err);
        setPopularTrips([]);
      });
  }, []);

  return (
    <div className="home-page">
      <Header onNavigate={onNavigate} notificationCount={notificationCount} /> {/* AJOUTER notificationCount */}
      
      <main className="main-content">
        {/* Hero Section */}
        <section className="hero-section">
            
        <h2 className="hero-title">
          OÙ SOUHAITEZ-VOUS<br/>ALLER?
        </h2>
          <div className="hero-content">
            <p className="hero-subtitle">
              Réservez votre billet de bus en quelques clics
            </p>
          </div>
        </section>

        {/* Formulaire de Recherche */}
        <section className="search-section">
          <SearchForm onSearch={onSearch} />
        </section>

        {/* Trajets Populaires */}
        <section className="popular-section">
          <div className="section-header">
            <h3 className="section-title">Trajets Populaires</h3>
            <span className="section-subtitle">
              Les plus réservés cette semaine
            </span>
          </div>

          <div className="trips-grid">
            {popularTrips.length === 0 ? (
              <p>Aucun trajet disponible pour le moment.</p>
            ) : (
              popularTrips.map(trip => (
                <TripCard 
                  key={trip.id_trajet} 
                  trip={trip}
                  onSelect={(selectedTrip) => {
                    if (typeof onNavigate === 'function') {
                      onNavigate('trip-details', selectedTrip);
                    }
                  }}
                />
              ))
            )}
          </div>
        <br/>
        <br/>
        <br/>
        <br/> 
        </section>
      </main>

      <Navigation active="home" onNavigate={onNavigate} />
    </div>
  );
}

export default Home;