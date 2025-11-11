import React, { useState } from 'react';
import { FaArrowLeft, FaEye, FaTimes, FaCheck, FaClock } from 'react-icons/fa';

function History({ onBack }) {
  const [reservations, setReservations] = useState([
    {
      id: 1,
      company: "Zieta Express",
      departure: "Pointe-Noire",
      destination: "Brazzaville",
      date: "2024-01-15",
      time: "08:00",
      price: "15.000 FCFA",
      status: "confirmé", // confirmé, en_attente, annulé
      passengers: 1,
      reference: "ZT20240115001"
    },
    {
      id: 2,
      company: "Bus Premium", 
      departure: "Brazzaville",
      destination: "Dolisie",
      date: "2024-01-10",
      time: "07:00",
      price: "12.000 FCFA",
      status: "en_attente",
      passengers: 2,
      reference: "ZT20240110002"
    }
  ]);

  const getStatusIcon = (status) => {
    switch(status) {
      case 'confirmé': return <FaCheck className="status-icon confirmed" />;
      case 'en_attente': return <FaClock className="status-icon pending" />;
      case 'annulé': return <FaTimes className="status-icon cancelled" />;
      default: return <FaClock className="status-icon pending" />;
    }
  };

  const handleViewTicket = (reservation) => {
    alert(`Voir ticket: ${reservation.reference}`);
    // Naviguer vers la page ticket
  };

  const handleCancel = (reservation) => {
    if (window.confirm(`Annuler la réservation ${reservation.reference} ?`)) {
      setReservations(prev => 
        prev.map(r => r.id === reservation.id ? {...r, status: 'annulé'} : r)
      );
    }
  };

  return (
    <div className="history-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Mes Réservations</h2>
      </header>

      <div className="reservations-list">
        {reservations.length > 0 ? (
          reservations.map(reservation => (
            <div key={reservation.id} className={`reservation-card ${reservation.status}`}>
              <div className="reservation-header">
                <div className="company-info">
                  <span className="company-name">{reservation.company}</span>
                  <div className="status">
                    {getStatusIcon(reservation.status)}
                    <span className={`status-text ${reservation.status}`}>
                      {reservation.status}
                    </span>
                  </div>
                </div>
                <div className="reservation-reference">
                  Ref: {reservation.reference}
                </div>
              </div>

              <div className="reservation-details">
                <div className="route">
                  <span className="city">{reservation.departure}</span>
                  <span className="arrow">→</span>
                  <span className="city">{reservation.destination}</span>
                </div>
                <div className="datetime">
                  {new Date(reservation.date).toLocaleDateString('fr-FR')} • {reservation.time}
                </div>
                <div className="passengers-price">
                  <span>{reservation.passengers} passager(s)</span>
                  <span className="price">{reservation.price}</span>
                </div>
              </div>

              <div className="reservation-actions">
                <button 
                  onClick={() => handleViewTicket(reservation)}
                  className="view-ticket-btn"
                >
                  <FaEye />
                  Voir le ticket
                </button>
                
                {reservation.status === 'confirmé' && (
                  <button 
                    onClick={() => handleCancel(reservation)}
                    className="cancel-btn"
                  >
                    <FaTimes />
                    Annuler
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="no-reservations">
            <h3>Aucune réservation</h3>
            <p>Vous n'avez pas encore de réservation</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default History;