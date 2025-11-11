import React from 'react';
import { FaClock, FaArrowRight } from 'react-icons/fa';


function TripCard({ trip, onSelect }) {
  // Fonction pour formater le prix
  const formatPrice = (price) => {
    if (!price) return '--';
    if (typeof price === 'number') return price.toLocaleString() + ' FCFA';
    if (!isNaN(Number(price))) return Number(price).toLocaleString() + ' FCFA';
    return price;
  };

  // Formatage heure
  const formatHour = (h) => {
    if (!h) return '--:--';
    if (typeof h === 'number') return h.toString().padStart(2, '0') + ':00';
    if (typeof h === 'string' && h.length <= 2) return h.padStart(2, '0') + ':00';
    if (typeof h === 'string' && h.includes(':')) return h;
    return h;
  };

  return (
    <div className="trip-card">
      <div className="trip-header">
        <div className="company-info">
          <div className="company-logo">
            {/* Affiche l'image de la compagnie si dispo, sinon un placeholder */}
            {trip.img && trip.img !== 'IMAGE' ? (
              <img src={trip.img} alt={trip.nom_compagnie} className="company-img" />
            ) : (
              <div className="company-img-placeholder">{(trip.nom_compagnie || '?').charAt(0)}</div>
            )}
          </div>
          <span className="company-name">{trip.nom_compagnie}</span>
        </div>
        <div className="price-section">
          <span className="price">{formatPrice(trip.prix)}</span>
        </div>
      </div>

      <div className="trip-details">
        <div className="route-info">
          <div className="time-section">
            <span className="time">{formatHour(trip.heure_départ)}</span>
            <span className="city">{trip.ville_depart}</span>
          </div>
          <div className="journey-section">
            <div className="duration">
              <FaClock className="clock-icon" />
              <span>{trip.durée_totale}h</span>
            </div>
            <div className="route-line">
              <div className="line"></div>
              <div className="dot start-dot"></div>
              <div className="dot end-dot"></div>
            </div>
          </div>
          <div className="time-section">
            <span className="time">{formatHour(trip.heure_arrivée)}</span>
            <span className="city">{trip.ville_arrivée}</span>
          </div>
        </div>
      </div>

      <button
        className="select-button"
        onClick={() => onSelect && onSelect(trip)}
      >
        <span>Sélectionner</span>
        <FaArrowRight className="arrow-icon" />
      </button>
    </div>
  );
}

export default TripCard;