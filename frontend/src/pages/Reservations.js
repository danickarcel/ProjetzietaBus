import React, { useState } from 'react';
import { FaArrowLeft, FaUser, FaPhone, FaEnvelope, FaIdCard, FaArrowRight } from 'react-icons/fa';

function Reservation({ reservationData, onBack, onConfirm }) {
  const [passengers, setPassengers] = useState(
    Array.from({ length: reservationData.passengers }, (_, index) => ({
      id: index + 1,
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      idNumber: ''
    }))
  );

  const [contactInfo, setContactInfo] = useState({
    phone: '',
    email: ''
  });

  const handlePassengerChange = (index, field, value) => {
    const updatedPassengers = [...passengers];
    updatedPassengers[index][field] = value;
    setPassengers(updatedPassengers);
  };

  const handleContactChange = (field, value) => {
    setContactInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation basique
    const isFormValid = passengers.every(passenger => 
      passenger.firstName && passenger.lastName && passenger.phone
    ) && contactInfo.phone;

    if (!isFormValid) {
      alert('Veuillez remplir tous les champs obligatoires pour chaque passager');
      return;
    }

    try {
      // Vérifier si l'utilisateur existe ou créer automatiquement
      const phoneNumber = contactInfo.phone.replace(/\s+/g, '');
      const registerResponse = await fetch('http://localhost:5000/api/auth/register-auto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telephone: phoneNumber,
          nom: passengers[0].lastName,
          prenom: passengers[0].firstName,
          email: contactInfo.email
        })
      });

      const registerData = await registerResponse.json();
      
      // Sauvegarder le token si nouveau compte
      if (registerData.token) {
        localStorage.setItem('authToken', registerData.token);
      }

      // Vérifier WhatsApp
      const whatsappResponse = await fetch('http://localhost:5000/api/check-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone: phoneNumber })
      });

      const whatsappData = await whatsappResponse.json();

      // Créer la réservation
      const reservationResponse = await fetch('http://localhost:5000/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${registerData.token || localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          client_id: registerData.client.id_client,
          id_trajet: reservationData.trip.id || reservationData.trip.id_trajet,
          date_reservation: new Date().toISOString().split('T')[0],
          prix: parseInt(reservationData.totalPrice.replace(/\D/g, '')),
          mode_paiement: 'mtn',
          nom_passager: `${passengers[0].firstName} ${passengers[0].lastName}`,
          num_telephone: phoneNumber,
          nombre_passagers: passengers.length
        })
      });

      const reservationResult = await reservationResponse.json();

      const reservationComplete = {
        ...reservationData,
        passengers,
        contactInfo,
        reservationId: reservationResult.reservationId,
        reservationNumber: reservationResult.num_reservation,
        clientId: registerData.client.id_client,
        hasWhatsApp: whatsappData.hasWhatsApp,
        token: registerData.token || localStorage.getItem('authToken')
      };

      onConfirm(reservationComplete);
    } catch (error) {
      console.error('Erreur lors de la réservation:', error);
      alert('Erreur lors de la création de la réservation. Veuillez réessayer.');
    }
  };

  const isFormValid = passengers.every(passenger => 
    passenger.firstName && passenger.lastName && passenger.phone
  ) && contactInfo.phone;

  return (
    <div className="reservation-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Informations de Réservation</h2>
      </header>

      <div className="reservation-content">
        {/* Récapitulatif du trajet */}
        <div className="trip-summary">
          <h3>Votre Trajet</h3>
          <div className="summary-card">
            <div className="route-summary">
              <span className="city">{reservationData.trip.departureCity}</span>
              <span className="arrow">→</span>
              <span className="city">{reservationData.trip.arrivalCity}</span>
            </div>
            <div className="details-summary">
              <div className="detail-item">
                <span>Compagnie:</span>
                <span>{reservationData.trip.company}</span>
              </div>
              <div className="detail-item">
                <span>Date:</span>
                <span>{new Date().toLocaleDateString('fr-FR')}</span>
              </div>
              <div className="detail-item">
                <span>Heure:</span>
                <span>{reservationData.trip.departureTime}</span>
              </div>
              <div className="detail-item">
                <span>Passagers:</span>
                <span>{reservationData.passengers}</span>
              </div>
            </div>
            <div className="price-summary">
              <span>Total:</span>
              <span className="total-price">{reservationData.totalPrice}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="reservation-form">
          {/* Informations de contact */}
          <div className="contact-section">
            <h3>Informations de Contact</h3>
            <div className="form-grid">
              <div className="input-group">
                <div className="input-icon">
                  <FaPhone />
                </div>
                <div className="input-content">
                  <label className="input-label">Numéro de téléphone *</label>
                  <input
                    type="tel"
                    placeholder="+242 XX XXX XXX"
                    value={contactInfo.phone}
                    onChange={(e) => handleContactChange('phone', e.target.value)}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <div className="input-icon">
                  <FaEnvelope />
                </div>
                <div className="input-content">
                  <label className="input-label">Email</label>
                  <input
                    type="email"
                    placeholder="votre@email.com"
                    value={contactInfo.email}
                    onChange={(e) => handleContactChange('email', e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Informations des passagers */}
          <div className="passengers-section">
            <h3>Informations des Passagers</h3>
            {passengers.map((passenger, index) => (
              <div key={passenger.id} className="passenger-form">
                <h4>Passager {index + 1}</h4>
                <div className="form-grid">
                  <div className="input-group">
                    <div className="input-icon">
                      <FaUser />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Prénom *</label>
                      <input
                        type="text"
                        placeholder="Prénom"
                        value={passenger.firstName}
                        onChange={(e) => handlePassengerChange(index, 'firstName', e.target.value)}
                        className="form-input"
                        required
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <div className="input-icon">
                      <FaUser />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Nom *</label>
                      <input
                        type="text"
                        placeholder="Nom"
                        value={passenger.lastName}
                        onChange={(e) => handlePassengerChange(index, 'lastName', e.target.value)}
                        className="form-input"
                        required
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <div className="input-icon">
                      <FaPhone />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Téléphone *</label>
                      <input
                        type="tel"
                        placeholder="Numéro de téléphone"
                        value={passenger.phone}
                        onChange={(e) => handlePassengerChange(index, 'phone', e.target.value)}
                        className="form-input"
                        required
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <div className="input-icon">
                      <FaIdCard />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Numéro de pièce</label>
                      <input
                        type="text"
                        placeholder="Numéro de pièce d'identité"
                        value={passenger.idNumber}
                        onChange={(e) => handlePassengerChange(index, 'idNumber', e.target.value)}
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bouton de confirmation */}
          <div className="reservation-actions">
            <button 
              type="submit" 
              className="confirm-button"
              disabled={!isFormValid}
            >
              <span>Confirmer la Réservation</span>
              <FaArrowRight className="arrow-icon" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Reservation;