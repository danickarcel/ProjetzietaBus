import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaPlus, FaEdit, FaTrash, FaSave, FaTimes } from 'react-icons/fa';

function ManageTrip({ onBack }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [formData, setFormData] = useState({
    nom_compagnie: '',
    date: '',
    durée_totale: '',
    heure_départ: '',
    heure_arrivée: '',
    ville_départ: '',
    ville_arrivée: '',
    prix: '',
    id_compagnie: 1,
    id_bus: 1
  });

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/trajets', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });
      const data = await response.json();
      setTrips(data);
    } catch (error) {
      console.error('Erreur récupération trajets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const url = editingTrip 
        ? `http://localhost:5000/api/trips/${editingTrip.id_trajet}`
        : 'http://localhost:5000/api/trips';
      
      const method = editingTrip ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        await fetchTrips();
        resetForm();
        alert(editingTrip ? 'Trajet modifié avec succès' : 'Trajet créé avec succès');
      } else {
        const error = await response.json();
        alert('Erreur: ' + error.error);
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (trip) => {
    setEditingTrip(trip);
    setFormData({
      nom_compagnie: trip.nom_compagnie || '',
      date: trip.date || '',
      durée_totale: trip.durée_totale || '',
      heure_départ: trip.heure_départ || '',
      heure_arrivée: trip.heure_arrivée || '',
      ville_départ: trip.ville_départ || '',
      ville_arrivée: trip.ville_arrivée || '',
      prix: trip.prix || '',
      id_compagnie: trip.id_compagnie || 1,
      id_bus: trip.id_bus || 1
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce trajet ?')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/trips/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });

      if (response.ok) {
        await fetchTrips();
        alert('Trajet supprimé avec succès');
      } else {
        alert('Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      nom_compagnie: '',
      date: '',
      durée_totale: '',
      heure_départ: '',
      heure_arrivée: '',
      ville_départ: '',
      ville_arrivée: '',
      prix: '',
      id_compagnie: 1,
      id_bus: 1
    });
    setEditingTrip(null);
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="manage-trip-page">
        <div className="loading-full">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="manage-trip-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Gestion des Trajets</h2>
      </header>

      <div className="manage-trip-content">
        <div className="trips-header">
          <h3>Liste des Trajets</h3>
          <button className="add-button" onClick={() => setShowForm(true)}>
            <FaPlus />
            Ajouter un Trajet
          </button>
        </div>

        {showForm && (
          <div className="trip-form-card">
            <div className="form-header">
              <h3>{editingTrip ? 'Modifier le Trajet' : 'Nouveau Trajet'}</h3>
              <button className="close-button" onClick={resetForm}>
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="trip-form">
              <div className="form-grid">
                <div className="form-group">
                  <label>Nom de la compagnie *</label>
                  <input
                    type="text"
                    name="nom_compagnie"
                    value={formData.nom_compagnie}
                    onChange={handleInputChange}
                    required
                    placeholder="Nom de la compagnie"
                  />
                </div>

                <div className="form-group">
                  <label>Date *</label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Durée totale (heures) *</label>
                  <input
                    type="number"
                    name="durée_totale"
                    value={formData.durée_totale}
                    onChange={handleInputChange}
                    required
                    placeholder="8"
                  />
                </div>

                <div className="form-group">
                  <label>Heure de départ *</label>
                  <input
                    type="time"
                    name="heure_départ"
                    value={formData.heure_départ}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Heure d'arrivée *</label>
                  <input
                    type="time"
                    name="heure_arrivée"
                    value={formData.heure_arrivée}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Ville de départ *</label>
                  <input
                    type="text"
                    name="ville_départ"
                    value={formData.ville_départ}
                    onChange={handleInputChange}
                    required
                    placeholder="Pointe-Noire"
                  />
                </div>

                <div className="form-group">
                  <label>Ville d'arrivée *</label>
                  <input
                    type="text"
                    name="ville_arrivée"
                    value={formData.ville_arrivée}
                    onChange={handleInputChange}
                    required
                    placeholder="Brazzaville"
                  />
                </div>

                <div className="form-group">
                  <label>Prix (FCFA) *</label>
                  <input
                    type="number"
                    name="prix"
                    value={formData.prix}
                    onChange={handleInputChange}
                    required
                    placeholder="12000"
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="cancel-button" onClick={resetForm}>
                  Annuler
                </button>
                <button type="submit" className="save-button">
                  <FaSave />
                  {editingTrip ? 'Modifier' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="trips-list">
          {trips.length === 0 ? (
            <div className="empty-state">
              <p>Aucun trajet disponible</p>
              <button className="add-button" onClick={() => setShowForm(true)}>
                <FaPlus />
                Ajouter le premier trajet
              </button>
            </div>
          ) : (
            <div className="trips-table">
              <table>
                <thead>
                  <tr>
                    <th>N° Trajet</th>
                    <th>Trajet</th>
                    <th>Compagnie</th>
                    <th>Date</th>
                    <th>Heure</th>
                    <th>Prix</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map(trip => (
                    <tr key={trip.id_trajet}>
                      <td>{trip.id_trajet}</td>
                      <td>
                        {trip.ville_départ} → {trip.ville_arrivée}
                      </td>
                      <td>{trip.nom_compagnie}</td>
                      <td>{new Date(trip.date).toLocaleDateString('fr-FR')}</td>
                      <td>{trip.heure_départ}h - {trip.heure_arrivée}h</td>
                      <td>{trip.prix} FCFA</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() => handleEdit(trip)}
                            title="Modifier"
                          >
                            <FaEdit />
                          </button>
                          <button
                            className="delete-button"
                            onClick={() => handleDelete(trip.id_trajet)}
                            title="Supprimer"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ManageTrip;

