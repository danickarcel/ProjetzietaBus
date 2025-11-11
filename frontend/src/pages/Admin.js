
import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaPlus, FaTrash } from 'react-icons/fa';

function Admin({ onBack }) {
  const [trips, setTrips] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    nom_compagnie: '',
    durée_totale: '',
    heure_départ: '',
    heure_arrivée: '',
    ville_départ: '',
    ville_arrivée: '',
    prix: '',
    seats_available: 40,
    img: ''
  });
  const [error, setError] = useState('');

  // Charger les trajets dynamiquement depuis l'API
  useEffect(() => {
    fetch('http://localhost:5000/api/trajets')
      .then(res => res.json())
      .then(data => setTrips(Array.isArray(data) ? data : []))
      .catch(() => setTrips([]));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Validation
    if (!formData.nom_compagnie || !formData.ville_départ || !formData.ville_arrivée || !formData.durée_totale || !formData.heure_départ || !formData.heure_arrivée || !formData.prix || !formData.img) {
      setError('Tous les champs sont obligatoires.');
      return;
    }
    if (parseInt(formData.prix) <= 0) {
      setError('Le prix doit être positif.');
      return;
    }
    setError('');
    // Appel API pour ajouter le trajet
    try {
      const response = await fetch('http://localhost:5000/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}` },
        body: JSON.stringify(formData)
      });
      if (!response.ok) throw new Error('Erreur lors de l\'ajout');
      const newTrip = await response.json();
      setTrips(prev => [newTrip, ...prev]);
      setShowForm(false);
      setFormData({
        nom_compagnie: '', durée_totale: '', heure_départ: '', heure_arrivée: '', ville_départ: '', ville_arrivée: '', prix: '', seats_available: 40, img: ''
      });
      alert('Trajet ajouté avec succès !');
    } catch (err) {
      setError('Erreur lors de l\'ajout du trajet.');
    }
  };

  const handleDelete = async (id_trajet) => {
    if (!window.confirm('Supprimer ce trajet ?')) return;
    try {
      const resp = await fetch(`http://localhost:5000/api/trips/${id_trajet}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}` }
      });
      if (!resp.ok) throw new Error();
      setTrips(prev => prev.filter(trip => trip.id_trajet !== id_trajet));
    } catch (e) {
      alert('Erreur lors de la suppression.');
    }
  };

  return (
    <div className="admin-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Administration - Mes Trajets</h2>
        <button 
          onClick={() => setShowForm(true)}
          className="add-button"
        >
          <FaPlus />
          Ajouter un trajet
        </button>
      </header>

      {showForm && (
        <div className="admin-form">
          <h3>Ajouter un nouveau trajet</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <input type="text" placeholder="Nom de la compagnie" value={formData.nom_compagnie} onChange={e => setFormData(prev => ({...prev, nom_compagnie: e.target.value}))} required />
              <input type="text" placeholder="Ville de départ" value={formData.ville_départ} onChange={e => setFormData(prev => ({...prev, ville_départ: e.target.value}))} required />
              <input type="text" placeholder="Ville d'arrivée" value={formData.ville_arrivée} onChange={e => setFormData(prev => ({...prev, ville_arrivée: e.target.value}))} required />
              <input type="text" placeholder="Durée (ex: 10h)" value={formData.durée_totale} onChange={e => setFormData(prev => ({...prev, durée_totale: e.target.value}))} required />
              <input type="time" placeholder="Heure de départ" value={formData.heure_départ} onChange={e => setFormData(prev => ({...prev, heure_départ: e.target.value}))} required />
              <input type="time" placeholder="Heure d'arrivée" value={formData.heure_arrivée} onChange={e => setFormData(prev => ({...prev, heure_arrivée: e.target.value}))} required />
              <input type="number" placeholder="Prix (FCFA)" value={formData.prix} onChange={e => setFormData(prev => ({...prev, prix: e.target.value}))} required />
              <input type="number" placeholder="Places disponibles" value={formData.seats_available} onChange={e => setFormData(prev => ({...prev, seats_available: e.target.value}))} required />
              <input type="text" placeholder="URL de l'image/logo de la compagnie" value={formData.img} onChange={e => setFormData(prev => ({...prev, img: e.target.value}))} required />
            </div>
            {error && <div className="form-error">{error}</div>}
            <div className="form-actions">
              <button type="submit">Ajouter le trajet</button>
              <button type="button" onClick={() => setShowForm(false)}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-trips">
        <h3>Mes trajets ({trips.length})</h3>
        {trips.length > 0 ? (
          <div className="trips-list">
            {trips.map(trip => (
              <div key={trip.id_trajet} className="admin-trip-card">
                <div className="trip-info">
                  <img src={trip.img} alt={trip.nom_compagnie} className="trip-logo" style={{width:40, height:40, borderRadius:'50%', objectFit:'cover', marginBottom:8}} />
                  <h4>{trip.ville_départ} → {trip.ville_arrivée}</h4>
                  <p><strong>Compagnie:</strong> {trip.nom_compagnie}</p>
                  <p><strong>Départ:</strong> {trip.heure_départ} • <strong>Arrivée:</strong> {trip.heure_arrivée}</p>
                  <p><strong>Durée:</strong> {trip.durée_totale} • <strong>Prix:</strong> {trip.prix} FCFA</p>
                  <p><strong>Places:</strong> {trip.seats_available}</p>
                </div>
                <button 
                  onClick={() => handleDelete(trip.id_trajet)}
                  className="delete-btn"
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-trips">
            <p>Aucun trajet ajouté pour le moment</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;