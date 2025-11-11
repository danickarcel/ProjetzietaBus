import React, { useState } from 'react';
import { FaStar } from 'react-icons/fa';
import { FaArrowLeft, FaClock, FaUsers, FaArrowRight } from 'react-icons/fa';


function TripDetails({ trip, onBack, onReserve }) {
  const [passengerCount, setPassengerCount] = useState(1);
  // Notation
  const [rating, setRating] = useState(0); // Note sélectionnée par l'utilisateur
  const [hover, setHover] = useState(null); // Pour effet hover sur les étoiles
  const [averageRating, setAverageRating] = useState(trip?.note_moyenne || 4.2); // Valeur par défaut
  const [reviewCount, setReviewCount] = useState(trip?.nombre_avis || 12); // Valeur par défaut
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasRated, setHasRated] = useState(false);

  // Données d'exemple si aucune trip n'est passée
  // Harmonisation des champs pour compatibilité avec la base
  const currentTrip = trip || {
    id_trajet: 1,
    nom_compagnie: "Zieta Express",
    prix: "15000",
    durée_totale: 10,
    heure_départ: "08:00",
    heure_arrivée: "18:00",
    ville_depart: "Pointe-Noire",
    ville_arrivee: "Brazzaville",
    seats: 40
  };

  const handlePassengerChange = (change) => {
    const newCount = passengerCount + change;
    if (newCount >= 1 && newCount <= 10) {
      setPassengerCount(newCount);
    }
  };

  const handleReservation = () => {
    const reservationData = {
      trip: currentTrip,
      passengers: passengerCount,
      totalPrice: calculateTotalPrice()
    };
    if (typeof onReserve === 'function') {
      onReserve(reservationData);
    }
  };

  const calculateTotalPrice = () => {
    // Prend en compte le champ prix (string ou number)
    let priceValue = currentTrip.prix || currentTrip.price || '0';
    let priceNumber = 0;
    if (typeof priceValue === 'string') {
      priceNumber = parseInt(priceValue.replace(/\D/g, ''));
    } else if (typeof priceValue === 'number') {
      priceNumber = priceValue;
    }
    return (priceNumber * passengerCount).toLocaleString() + ' FCFA';
  };

  return (
    <div className="trip-details-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Détails du Trajet</h2>
      </header>

      {/* Bloc Note Moyenne & Notation */}
      <div className="rating-section-details">
        <div className="average-rating-details">
          <span className="average-rating-value">{averageRating.toFixed(1)}</span>
          <span className="star-icons">
            {[...Array(5)].map((_, i) => (
              <FaStar key={i} color={i < Math.round(averageRating) ? '#FFD700' : '#e4e5e9'} />
            ))}
          </span>
          <span className="review-count-details">({reviewCount} avis)</span>
        </div>
        <div className="user-rating-details">
          <span>Votre note :</span>
          {[...Array(5)].map((_, i) => {
            const starValue = i + 1;
            return (
              <label key={starValue} style={{ cursor: hasRated ? 'not-allowed' : 'pointer' }}>
                <input
                  type="radio"
                  name="rating"
                  value={starValue}
                  style={{ display: 'none' }}
                  disabled={hasRated || isSubmitting}
                  onClick={() => !hasRated && setRating(starValue)}
                  onChange={() => {}}
                />
                <FaStar
                  size={22}
                  color={starValue <= (hover || rating) ? '#FFD700' : '#e4e5e9'}
                  onMouseEnter={() => !hasRated && setHover(starValue)}
                  onMouseLeave={() => !hasRated && setHover(null)}
                  style={{ transition: 'color 0.2s' }}
                />
              </label>
            );
          })}
          <button
            className="submit-rating-btn"
            disabled={hasRated || rating === 0 || isSubmitting}
            onClick={async () => {
              if (hasRated || rating === 0) return;
              setIsSubmitting(true);
              try {
                // Appel API pour enregistrer la note (à adapter selon l'API backend)
                const response = await fetch(`/api/trips/${currentTrip.id_trajet}/rate`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ note: rating })
                });
                if (response.ok) {
                  // Simuler la mise à jour de la moyenne et du nombre d'avis
                  setAverageRating((prev) => ((prev * reviewCount + rating) / (reviewCount + 1)));
                  setReviewCount((prev) => prev + 1);
                  setHasRated(true);
                } else {
                  alert("Erreur lors de l'envoi de la note.");
                }
              } catch (err) {
                alert("Erreur réseau lors de l'envoi de la note.");
              }
              setIsSubmitting(false);
            }}
            style={{ marginLeft: 12 }}
          >
            {hasRated ? 'Merci !' : isSubmitting ? 'Envoi...' : 'Noter'}
          </button>
        </div>
      </div>

      <div className="trip-details-content">
        {/* Carte du trajet */}
        <div className="trip-card-large">
          <div className="trip-header-large">
            <div className="company-info-large">
              <span className="company-name-large">{currentTrip.nom_compagnie}</span>
            </div>
            <div className="price-section-large">
              <span className="price-large">{currentTrip.prix} FCFA</span>
              <div className="seats-available-large">
                <FaUsers className="seats-icon" />
                <span>{currentTrip.seats || 40} places</span>
              </div>
            </div>
          </div>

          <div className="trip-details-large">
            <div className="route-info-large">
              <div className="time-section-large">
                <span className="time-large">{currentTrip.heure_départ}</span>
                <span className="city-large">{currentTrip.ville_depart}</span>
              </div>
              
              <div className="journey-section-large">
                <div className="duration-large">
                  <FaClock className="clock-icon" />
                  <span>{currentTrip.durée_totale}h</span>
                </div>
                <div className="route-line-large">
                  <div className="line-large"></div>
                  <div className="dot-large start-dot-large"></div>
                  <div className="dot-large end-dot-large"></div>
                </div>
              </div>
              
              <div className="time-section-large">
                <span className="time-large">{currentTrip.heure_arrivée}</span>
                <span className="city-large">{currentTrip.ville_arrivee}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sélection du nombre de passagers */}
        <div className="passenger-section-details">
          <h3>Nombre de passagers</h3>
          <div className="passenger-selector-details">
            <button 
              className="passenger-btn-details"
              onClick={() => handlePassengerChange(-1)}
              disabled={passengerCount <= 1}
            >
              -
            </button>
            <span className="passenger-count-details">{passengerCount}</span>
            <button 
              className="passenger-btn-details"
              onClick={() => handlePassengerChange(1)}
              disabled={passengerCount >= 10}
            >
              +
            </button>
          </div>
          <div className="passenger-types-details">
            <span>{passengerCount} Adulte(s)</span>
          </div>
        </div>

        {/* Résumé du prix */}
        <div className="price-summary-details">
          <h3>Résumé du prix</h3>
          <div className="price-breakdown-details">
            <div className="price-item-details">
              <span>{passengerCount} x {currentTrip.prix} FCFA</span>
              <span>{calculateTotalPrice()}</span>
            </div>
            <div className="price-total-details">
              <span>Total</span>
              <span className="total-amount-details">{calculateTotalPrice()}</span>
            </div>
          </div>
        </div>

        {/* Bouton de réservation */}
        <div className="reservation-actions-details">
          <button className="reserve-button-details" onClick={handleReservation}>
            <span>Continuer vers la réservation</span>
            <FaArrowRight className="arrow-icon" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default TripDetails;