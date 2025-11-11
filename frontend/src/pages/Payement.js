import React, { useState } from 'react';
import { FaArrowLeft, FaCreditCard, FaMobile, FaCheck, FaLock, FaCalendarAlt, FaUser } from 'react-icons/fa';
import { processPayment } from '../services/PayementServices.js';

function Payment({ reservationData, onBack, onPaymentSuccess }) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [cardInfo, setCardInfo] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const paymentMethods = [
    {
      id: 'mtn',
      name: 'MTN MOMO',
      icon: FaMobile,
      description: 'Paiement sécurisé Mobile Money',
      color: '#FFC107'
    },
    {
      id: 'airtel',
      name: 'AIRTEL MONEY', 
      icon: FaMobile,
      description: 'Paiement sécurisé Mobile Money',
      color: '#E61E2B'
    },
    {
      id: 'card',
      name: 'Carte Bancaire',
      icon: FaCreditCard,
      description: 'Visa, Mastercard, UnionPay',
      color: '#007bff'
    }
  ];

  const handlePayment = async () => {
    if (!selectedMethod) {
      setError('Veuillez sélectionner un mode de paiement');
      return;
    }

    // Validation des données
    if ((selectedMethod === 'mtn' || selectedMethod === 'airtel') && !phoneNumber) {
      setError('Veuillez entrer votre numéro de téléphone');
      return;
    }

    if (selectedMethod === 'card' && (!cardInfo.number || !cardInfo.expiry || !cardInfo.cvv || !cardInfo.name)) {
      setError('Veuillez remplir tous les champs de la carte');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      // Préparer les données de paiement
      const amount = parseFloat(reservationData.totalPrice.replace(/\D/g, ''));
      const reference = `ZT${Date.now()}`;

      const paymentData = {
        amount: amount,
        phoneNumber: phoneNumber,
        currency: 'XAF',
        reference: reference,
        reservationId: reservationData.reservationNumber,
        description: `Trajet ${reservationData.trip.departureCity} - ${reservationData.trip.arrivalCity}`
      };

      if (selectedMethod === 'card') {
        paymentData.cardInfo = cardInfo;
      }

      // Traitement du paiement
      console.log(`🔄 Début du paiement ${selectedMethod.toUpperCase()}`);
      
      const paymentResult = await processPayment(selectedMethod, paymentData);

      if (paymentResult.success) {
        console.log('Paiement réussi:', paymentResult);
        
        // Ajouter les infos de réservation au résultat
        const completeResult = {
          ...paymentResult,
          reservation: reservationData,
          passengers: reservationData.passengers,
          trip: reservationData.trip
        };

        onPaymentSuccess(completeResult);
      } else {
        throw new Error('Paiement échoué');
      }

    } catch (error) {
      console.error('❌ Erreur paiement:', error);
      setError(`Erreur de paiement: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCardInputChange = (field, value) => {
    setCardInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const formatCardNumber = (value) => {
    return value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
  };

  const formatExpiry = (value) => {
    return value.replace(/\//g, '').replace(/(\d{2})(\d{2})/, '$1/$2');
  };

  return (
    <div className="payment-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Paiement Sécurisé</h2>
      </header>

      <div className="payment-content">
        {/* Message d'erreur */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Récapitulatif */}
        <div className="payment-summary">
          <h3>Récapitulatif de paiement</h3>
          <div className="summary-card">
            <div className="summary-item">
              <span>Trajet:</span>
              <span>{reservationData.trip.departureCity} → {reservationData.trip.arrivalCity}</span>
            </div>
            <div className="summary-item">
              <span>Compagnie:</span>
              <span>{reservationData.trip.company}</span>
            </div>
            <div className="summary-item">
              <span>Passagers:</span>
              <span>{reservationData.passengers.length}</span>
            </div>
            <div className="summary-item total">
              <span>Total à payer:</span>
              <span className="total-amount">{reservationData.totalPrice}</span>
            </div>
          </div>
        </div>

        {/* Méthodes de paiement */}
        <div className="payment-methods-section">
          <h3>Méthode de paiement</h3>
          <div className="methods-grid">
            {paymentMethods.map(method => (
              <div
                key={method.id}
                className={`method-card ${selectedMethod === method.id ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedMethod(method.id);
                  setError('');
                }}
              >
                <div className="method-icon" style={{ color: method.color }}>
                  <method.icon />
                </div>
                <div className="method-info">
                  <h4>{method.name}</h4>
                  <p>{method.description}</p>
                </div>
                {selectedMethod === method.id && (
                  <div className="method-check">
                    <FaCheck />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Formulaire selon la méthode choisie */}
        {selectedMethod && (
          <div className="payment-form-section">
            <h3>Informations de paiement</h3>
            
            {(selectedMethod === 'mtn' || selectedMethod === 'airtel') && (
              <div className="momo-form">
                <div className="input-group">
                  <div className="input-icon">
                    <FaMobile />
                  </div>
                  <div className="input-content">
                    <label className="input-label">
                      Numéro {selectedMethod === 'mtn' ? 'MTN' : 'AIRTEL'} *
                    </label>
                    <input
                      type="tel"
                      placeholder="+242 06 123 45 67"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="form-input"
                      disabled={isProcessing}
                    />
                  </div>
                </div>
                <div className="momo-info">
                  <p>
                    <strong>Instructions:</strong> Vous recevrez une demande de confirmation 
                    sur votre téléphone. Entrez votre code secret Mobile Money pour confirmer le paiement.
                  </p>
                </div>
              </div>
            )}

            {selectedMethod === 'card' && (
              <div className="card-form">
                <div className="form-grid">
                  <div className="input-group">
                    <div className="input-icon">
                      <FaCreditCard />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Numéro de carte *</label>
                      <input
                        type="text"
                        placeholder="1234 5678 9012 3456"
                        value={cardInfo.number}
                        onChange={(e) => handleCardInputChange('number', formatCardNumber(e.target.value))}
                        className="form-input"
                        maxLength="19"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <div className="input-icon">
                      <FaCalendarAlt />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Expiration *</label>
                      <input
                        type="text"
                        placeholder="MM/AA"
                        value={cardInfo.expiry}
                        onChange={(e) => handleCardInputChange('expiry', formatExpiry(e.target.value))}
                        className="form-input"
                        maxLength="5"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <div className="input-icon">
                      <FaLock />
                    </div>
                    <div className="input-content">
                      <label className="input-label">CVV *</label>
                      <input
                        type="text"
                        placeholder="123"
                        value={cardInfo.cvv}
                        onChange={(e) => handleCardInputChange('cvv', e.target.value.replace(/\D/g, ''))}
                        className="form-input"
                        maxLength="3"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="input-group full-width">
                    <div className="input-icon">
                      <FaUser />
                    </div>
                    <div className="input-content">
                      <label className="input-label">Nom sur la carte *</label>
                      <input
                        type="text"
                        placeholder="JEAN DUPONT"
                        value={cardInfo.name}
                        onChange={(e) => handleCardInputChange('name', e.target.value.toUpperCase())}
                        className="form-input"
                        disabled={isProcessing}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="security-info">
                  <FaLock className="lock-icon" />
                  <span>Paiement 100% sécurisé SSL/TLS</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bouton de paiement */}
        <div className="payment-actions">
          <button 
            className={`pay-button ${isProcessing ? 'processing' : ''}`}
            onClick={handlePayment}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <div className="spinner"></div>
                <span>Traitement en cours...</span>
              </>
            ) : (
              <>
                <FaLock className="lock-icon" />
                <span>Payer {reservationData.totalPrice}</span>
              </>
            )}
          </button>
          
          {isProcessing && (
            <div className="processing-info">
              <p>Ne quittez pas cette page pendant le traitement...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Payment;