import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaDownload, FaShare, /*FaQrcode*/ FaCheckCircle, FaClock, FaMapMarkerAlt } from 'react-icons/fa';
import { useLocation /*useNavigate*/ } from 'react-router-dom';

function Ticket({ onBack }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const reservationData = location.state?.reservationData || location.state?.paymentResult;

  useEffect(() => {
    const fetchTicket = async () => {
      if (reservationData?.reservationId) {
        try {
          // Générer le ticket avec QR code
          const response = await fetch('http://localhost:5000/api/tickets/generate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('authToken')}`
            },
            body: JSON.stringify({
              reservationId: reservationData.reservationId,
              numero_siege: reservationData.numero_siege || ''
            })
          });

          if (response.ok) {
            const ticketData = await response.json();
            setTicket(ticketData);
          }
        } catch (error) {
          console.error('Erreur récupération ticket:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };

    fetchTicket();
  }, [reservationData]);

  const handleDownload = () => {
    if (ticket?.qrCode) {
      const link = document.createElement('a');
      link.href = ticket.qrCode;
      link.download = `ticket-${ticket.reservation.num_reservation}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleShare = async () => {
    if (navigator.share && ticket) {
      try {
        await navigator.share({
          title: 'Mon ticket ZietaBus',
          text: `Ticket de réservation ${ticket.reservation.num_reservation}`,
          url: ticket.qrCode
        });
      } catch (error) {
        console.log('Erreur partage:', error);
      }
    } else {
      // Fallback: copier le lien
      navigator.clipboard.writeText(ticket?.qrCode || '');
      alert('Lien copié dans le presse-papiers');
    }
  };

  if (loading) {
    return (
      <div className="ticket-page">
        <div className="loading-full">Chargement du ticket...</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="ticket-page">
        <header className="page-header">
          <button onClick={onBack} className="back-button">
            <FaArrowLeft />
            Retour
          </button>
          <h2>Ticket</h2>
        </header>
        <div className="ticket-error">
          <p>Aucun ticket disponible</p>
        </div>
      </div>
    );
  }

  const reservation = ticket.reservation;

  return (
    <div className="ticket-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Votre Ticket</h2>
      </header>

      <div className="ticket-content">
        {/* Carte de confirmation */}
        <div className="ticket-confirmation-card">
          <div className="confirmation-header">
            <FaCheckCircle className="success-icon" />
            <h3>Réservation Confirmée</h3>
          </div>
          <p className="confirmation-text">
            Votre ticket a été envoyé par {reservation.num_telephone ? 'WhatsApp' : 'SMS'}
          </p>
        </div>

        {/* Carte du ticket */}
        <div className="ticket-card">
          <div className="ticket-header">
            <div className="ticket-logo">
              <h2>ZietaBus</h2>
            </div>
            <div className="ticket-status">
              <span className="status-badge valid">Valide</span>
            </div>
          </div>

          {/* QR Code */}
          <div className="ticket-qr-section">
            <div className="qr-code-container">
              <img src={ticket.qrCode} alt="QR Code" className="qr-code-image" />
            </div>
            <p className="qr-instruction">
              Présentez ce code QR lors de l'embarquement
            </p>
          </div>

          {/* Informations du trajet */}
          <div className="ticket-details">
            <div className="ticket-route">
              <div className="route-point">
                <div className="route-icon departure">
                  <FaMapMarkerAlt />
                </div>
                <div className="route-info">
                  <span className="route-time">{reservation.heure_départ || '08:00'}</span>
                  <span className="route-city">{reservation.ville_départ || reservation.departureCity}</span>
                </div>
              </div>

              <div className="route-line">
                <div className="line"></div>
                <div className="duration">
                  <FaClock />
                  <span>{reservation.durée_totale || 8}h</span>
                </div>
              </div>

              <div className="route-point">
                <div className="route-icon arrival">
                  <FaMapMarkerAlt />
                </div>
                <div className="route-info">
                  <span className="route-time">{reservation.heure_arrivée || '16:00'}</span>
                  <span className="route-city">{reservation.ville_arrivée || reservation.arrivalCity}</span>
                </div>
              </div>
            </div>

            <div className="ticket-info-grid">
              <div className="info-item">
                <span className="info-label">Numéro de réservation</span>
                <span className="info-value">{reservation.num_reservation || 'N/A'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Numéro de trajet</span>
                <span className="info-value">{reservation.Num_trajet || 'N/A'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Date de voyage</span>
                <span className="info-value">
                  {new Date(reservation.date_reservation).toLocaleDateString('fr-FR')}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Compagnie</span>
                <span className="info-value">{reservation.nom_compagnie || 'Zieta Express'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Passager</span>
                <span className="info-value">{reservation.nom_passager || 'N/A'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Prix</span>
                <span className="info-value">{reservation.prix || 0} FCFA</span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="ticket-instructions">
            <h4>Instructions importantes</h4>
            <ul>
              <li>Arrivez au moins 30 minutes avant le départ</li>
              <li>Présentez ce QR code à l'embarqueur</li>
              <li>Gardez une pièce d'identité avec vous</li>
              <li>En cas de perte, contactez le support</li>
            </ul>
          </div>
        </div>

        {/* Actions */}
        <div className="ticket-actions">
          <button className="action-button download" onClick={handleDownload}>
            <FaDownload />
            <span>Télécharger</span>
          </button>
          <button className="action-button share" onClick={handleShare}>
            <FaShare />
            <span>Partager</span>
          </button>
        </div>

        {/* Lien de confirmation */}
        <div className="ticket-confirmation-link">
          <a href=" " className="confirm-link">
            Confirmer l'enregistrement avec votre Ticket
          </a>
        </div>
      </div>
    </div>
  );
}

export default Ticket;

