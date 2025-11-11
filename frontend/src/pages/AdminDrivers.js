import React, { useEffect, useState } from 'react';
import { FaArrowLeft, FaPlus, FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import { adminService } from '../services/api.js';

function AdminDrivers({ onBack }) {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newDriver, setNewDriver] = useState({ nom: '', prenom: '' });
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminService.getDrivers();
      setDrivers(Array.isArray(res) ? res : []);
    } catch (e) {
      setError(e.message || 'Erreur chargement chauffeurs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    try {
      setError('');
      await adminService.addDriver(newDriver);
      setCreating(false);
      setNewDriver({ nom: '', prenom: '' });
      await load();
    } catch (e) {
      setError(e.message || 'Erreur création chauffeur');
    }
  };

  const handleUpdate = async (id) => {
    try {
      await adminService.updateDriver(id, editValues);
      setEditingId(null);
      setEditValues({});
      await load();
    } catch (e) {
      setError(e.message || 'Erreur mise à jour chauffeur');
    }
  };

  return (
    <div className="admin-drivers-page">
      <header className="page-header">
        <button className="back-button" onClick={onBack}><FaArrowLeft />Retour</button>
        <h2>Chauffeurs</h2>
        <button className="add-trip-btn" onClick={() => setCreating(v => !v)}>
          {creating ? <><FaTimes /> Annuler</> : <><FaPlus /> Ajouter</>}
        </button>
      </header>

      <div className="admin-dashboard-page">
        <div className="dashboard-content">
          {error && <div className="form-error">{error}</div>}

          {creating && (
            <div className="dashboard-section">
              <h3>Ajouter un chauffeur</h3>
              <div className="form-grid">
                <input placeholder="Nom" value={newDriver.nom} onChange={e => setNewDriver(v => ({...v, nom: e.target.value}))} />
                <input placeholder="Prénom" value={newDriver.prenom} onChange={e => setNewDriver(v => ({...v, prenom: e.target.value}))} />
              </div>
              <div style={{ marginTop: 16 }}>
                <button className="add-trip-btn" onClick={handleCreate}><FaSave /> Enregistrer</button>
              </div>
            </div>
          )}

          <div className="dashboard-section">
            <h3>Liste des chauffeurs</h3>
            {loading ? (
              <div>Chargement...</div>
            ) : (
              <div className="results-grid">
                {drivers.map(d => (
                  <div key={d.Id_chauffeur || d.id} className="trip-card">
                    {editingId === (d.Id_chauffeur || d.id) ? (
                      <div className="form-grid">
                        <input defaultValue={d.nom} onChange={e => setEditValues(ev => ({...ev, nom: e.target.value}))} />
                        <input defaultValue={d.prenom} onChange={e => setEditValues(ev => ({...ev, prenom: e.target.value}))} />
                      </div>
                    ) : (
                      <>
                        <div className="trip-header">
                          <div className="company-info">
                            <span className="company-name">{d.nom} {d.prenom}</span>
                            <span className="rating">ID: {d.Id_chauffeur || d.id}</span>
                          </div>
                        </div>
                      </>
                    )}
                    <div style={{ display: 'flex', gap: 8 }}>
                      {editingId === (d.Id_chauffeur || d.id) ? (
                        <button className="select-button" onClick={() => handleUpdate(d.Id_chauffeur || d.id)}><FaSave /> Sauver</button>
                      ) : (
                        <button className="select-button" onClick={() => { setEditingId(d.Id_chauffeur || d.id); setEditValues({}); }}><FaEdit /> Modifier</button>
                      )}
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

export default AdminDrivers;
