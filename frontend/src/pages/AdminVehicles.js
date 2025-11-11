import React, { useEffect, useState } from 'react';
import { FaArrowLeft, FaPlus, FaTrash, FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import { adminService } from '../services/api.js';

function AdminVehicles({ onBack }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    immatriculation: '', modèle: '', capacité: '', statut: 'actif', chauffeur_assigné: '', id_compagnie: ''
  });
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminService.getVehicles();
      setVehicles(Array.isArray(res) ? res : []);
    } catch (e) {
      setError(e.message || 'Erreur chargement véhicules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    try {
      setError('');
      await adminService.addVehicle(newVehicle);
      setCreating(false);
      setNewVehicle({ immatriculation: '', modèle: '', capacité: '', statut: 'actif', chauffeur_assigné: '', id_compagnie: '' });
      await load();
    } catch (e) {
      setError(e.message || 'Erreur création véhicule');
    }
  };

  const handleUpdate = async (id) => {
    try {
      await adminService.updateVehicle(id, editValues);
      setEditingId(null);
      setEditValues({});
      await load();
    } catch (e) {
      setError(e.message || 'Erreur mise à jour véhicule');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce véhicule ?')) return;
    try {
      await adminService.deleteVehicle(id);
      await load();
    } catch (e) {
      setError(e.message || 'Erreur suppression véhicule');
    }
  };

  return (
    <div className="admin-vehicles-page">
      <header className="page-header">
        <button className="back-button" onClick={onBack}><FaArrowLeft />Retour</button>
        <h2>Véhicules</h2>
        <button className="add-trip-btn" onClick={() => setCreating(v => !v)}>
          {creating ? <><FaTimes /> Annuler</> : <><FaPlus /> Ajouter</>}
        </button>
      </header>

      <div className="admin-dashboard-page">
        <div className="dashboard-content">
          {error && <div className="form-error">{error}</div>}

          {creating && (
            <div className="dashboard-section">
              <h3>Ajouter un véhicule</h3>
              <div className="form-grid">
                <input placeholder="Immatriculation" value={newVehicle.immatriculation} onChange={e => setNewVehicle(v => ({...v, immatriculation: e.target.value}))} />
                <input placeholder="Modèle" value={newVehicle.modèle} onChange={e => setNewVehicle(v => ({...v, modèle: e.target.value}))} />
                <input placeholder="Capacité" value={newVehicle.capacité} onChange={e => setNewVehicle(v => ({...v, capacité: e.target.value}))} />
                <input placeholder="Chauffeur assigné" value={newVehicle.chauffeur_assigné} onChange={e => setNewVehicle(v => ({...v, chauffeur_assigné: e.target.value}))} />
                <input placeholder="ID Compagnie" value={newVehicle.id_compagnie} onChange={e => setNewVehicle(v => ({...v, id_compagnie: e.target.value}))} />
                <select value={newVehicle.statut} onChange={e => setNewVehicle(v => ({...v, statut: e.target.value}))}>
                  <option value="actif">actif</option>
                  <option value="maintenance">maintenance</option>
                  <option value="hors_service">hors_service</option>
                </select>
              </div>
              <div style={{ marginTop: 16 }}>
                <button className="add-trip-btn" onClick={handleCreate}><FaSave /> Enregistrer</button>
              </div>
            </div>
          )}

          <div className="dashboard-section">
            <h3>Liste des véhicules</h3>
            {loading ? (
              <div>Chargement...</div>
            ) : (
              <div className="results-grid">
                {vehicles.map(v => (
                  <div key={v.Id_bus || v.id} className="trip-card">
                    {editingId === (v.Id_bus || v.id) ? (
                      <div className="form-grid">
                        <input defaultValue={v.immatriculation} onChange={e => setEditValues(ev => ({...ev, immatriculation: e.target.value}))} />
                        <input defaultValue={v.modèle} onChange={e => setEditValues(ev => ({...ev, modèle: e.target.value}))} />
                        <input defaultValue={v.capacité} onChange={e => setEditValues(ev => ({...ev, capacité: e.target.value}))} />
                        <input defaultValue={v['chauffeur-assigné']} onChange={e => setEditValues(ev => ({...ev, ['chauffeur-assigné']: e.target.value}))} />
                        <input defaultValue={v['id-compagnie']} onChange={e => setEditValues(ev => ({...ev, ['id-compagnie']: e.target.value}))} />
                        <select defaultValue={v.statut} onChange={e => setEditValues(ev => ({...ev, statut: e.target.value}))}>
                          <option value="actif">actif</option>
                          <option value="maintenance">maintenance</option>
                          <option value="hors_service">hors_service</option>
                        </select>
                      </div>
                    ) : (
                      <>
                        <div className="trip-header">
                          <div className="company-info">
                            <span className="company-name">{v.immatriculation}</span>
                            <span className="rating">{v.modèle} • {v.capacité} places</span>
                          </div>
                        </div>
                        <div className="trip-details">
                          <div className="route-info">
                            <div className="time-section">
                              <span className="city">Statut</span>
                              <span className="time">{v.statut}</span>
                            </div>
                            <div className="time-section">
                              <span className="city">Chauffeur</span>
                              <span className="time">{v['chauffeur-assigné'] || '-'}</span>
                            </div>
                            <div className="time-section">
                              <span className="city">Compagnie</span>
                              <span className="time">{v['id-compagnie'] || '-'}</span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                    <div style={{ display: 'flex', gap: 8 }}>
                      {editingId === (v.Id_bus || v.id) ? (
                        <button className="select-button" onClick={() => handleUpdate(v.Id_bus || v.id)}><FaSave /> Sauver</button>
                      ) : (
                        <button className="select-button" onClick={() => { setEditingId(v.Id_bus || v.id); setEditValues({}); }}><FaEdit /> Modifier</button>
                      )}
                      <button className="select-button" onClick={() => handleDelete(v.Id_bus || v.id)} style={{ background: '#dc2626' }}><FaTrash /> Supprimer</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminVehicles;


