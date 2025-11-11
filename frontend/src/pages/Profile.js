import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaUser, FaEdit, FaSave, FaCalendarAlt, FaMapMarkerAlt, FaPhone } from 'react-icons/fa';

function Profile({ onBack }) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState({
    nom: '',
    prénom: '',
    date_naissance: '',
    ville_origine: '',
    téléphone: '',
    has_whatsapp: false,
    stats: {
      total_reservations: 0,
      total_depense: 0,
      reservations_confirmees: 0,
      reservations_annulees: 0
    },
    reservations_recentes: []
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('http://localhost:5000/api/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUserData(data);
      } else {
        console.error('Erreur chargement profil');
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('http://localhost:5000/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          nom: userData.nom,
          prénom: userData.prénom,
          date_naissance: userData.date_naissance,
          ville_origine: userData.ville_origine,
          téléphone: userData.téléphone
        })
      });

      if (response.ok) {
        setIsEditing(false);
        await loadProfile();
        alert('Profil mis à jour avec succès !');
      } else {
        const error = await response.json();
        alert('Erreur: ' + (error.error || 'Impossible de mettre à jour le profil'));
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors de la mise à jour du profil');
    }
  };

  const handleInputChange = (field, value) => {
    setUserData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="loading-full">Chargement du profil...</div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Mon Profil</h2>
        <button 
          onClick={isEditing ? handleSave : () => setIsEditing(true)}
          className="edit-button"
        >
          {isEditing ? <FaSave /> : <FaEdit />}
          {isEditing ? 'Sauvegarder' : 'Modifier'}
        </button>
      </header>

      <div className="profile-content">
        <div className="profile-header">
          <div className="avatar">
            <FaUser className="avatar-icon" />
          </div>
          <h3 className="user-name">{userData.nom || ''} {userData.prénom || ''}</h3>
          <p className="user-id">Tél: {userData.téléphone || 'Non renseigné'}</p>
          {userData.has_whatsapp && <p className="whatsapp-badge">✓ WhatsApp disponible</p>}
        </div>

        <div className="profile-details">
          <div className="detail-group">
            <label>
              <FaUser className="detail-icon" />
              Nom
            </label>
            {isEditing ? (
              <input
                type="text"
                value={userData.nom || ''}
                onChange={(e) => handleInputChange('nom', e.target.value)}
                className="edit-input"
                placeholder="Votre nom"
              />
            ) : (
              <span className="detail-value">{userData.nom || 'Non renseigné'}</span>
            )}
          </div>

          <div className="detail-group">
            <label>
              <FaUser className="detail-icon" />
              Prénom
            </label>
            {isEditing ? (
              <input
                type="text"
                value={userData.prénom || ''}
                onChange={(e) => handleInputChange('prénom', e.target.value)}
                className="edit-input"
                placeholder="Votre prénom"
              />
            ) : (
              <span className="detail-value">{userData.prénom || 'Non renseigné'}</span>
            )}
          </div>

          <div className="detail-group">
            <label>
              <FaCalendarAlt className="detail-icon" />
              Date de naissance
            </label>
            {isEditing ? (
              <input
                type="date"
                value={userData.date_naissance || ''}
                onChange={(e) => handleInputChange('date_naissance', e.target.value)}
                className="edit-input"
              />
            ) : (
              <span className="detail-value">
                {userData.date_naissance ? new Date(userData.date_naissance).toLocaleDateString('fr-FR') : 'Non renseigné'}
              </span>
            )}
          </div>

          <div className="detail-group">
            <label>
              <FaMapMarkerAlt className="detail-icon" />
              Ville d'origine
            </label>
            {isEditing ? (
              <input
                type="text"
                value={userData.ville_origine || ''}
                onChange={(e) => handleInputChange('ville_origine', e.target.value)}
                className="edit-input"
                placeholder="Votre ville"
              />
            ) : (
              <span className="detail-value">{userData.ville_origine || 'Non renseigné'}</span>
            )}
          </div>

          <div className="detail-group">
            <label>
              <FaPhone className="detail-icon" />
              Numéro de téléphone
            </label>
            {isEditing ? (
              <input
                type="tel"
                value={userData.téléphone || ''}
                onChange={(e) => handleInputChange('téléphone', e.target.value)}
                className="edit-input"
                placeholder="+242 05 123 45 67"
              />
            ) : (
              <span className="detail-value">{userData.téléphone || 'Non renseigné'}</span>
            )}
          </div>
        </div>

        <div className="stats-section">
          <h4>Statistiques</h4>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">Réservations</span>
              <span className="stat-value">{userData.stats?.total_reservations || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Total dépensé</span>
              <span className="stat-value">{(userData.stats?.total_depense || 0).toLocaleString()} FCFA</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Confirmées</span>
              <span className="stat-value">{userData.stats?.reservations_confirmees || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Annulées</span>
              <span className="stat-value">{userData.stats?.reservations_annulees || 0}</span>
            </div>
          </div>
        </div>

        <div className="preferences-section">
          <h4>Préférences de paiement</h4>
          <div className="payment-methods">
            <div className="payment-method active">
              <span>MTN MOMO</span>
            </div>
            <div className="payment-method">
              <span>AIRTEL MOMO</span>
            </div>
            <div className="payment-method">
              <span>Carte Bancaire</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;