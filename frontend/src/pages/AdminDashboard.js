import React from 'react';

function AdminDashboard({ onBack, onAddTrip }) {
  return (
    <div className="admin-dashboard-page">
      <header className="page-header">
        <button className="back-button" onClick={onBack}>Retour</button>
        <h2>Tableau de bord Compagnie</h2>
      </header>
      <div className="dashboard-content">
        <div className="dashboard-section">
          <h3>Gestion des trajets</h3>
          <button className="add-trip-btn" onClick={onAddTrip}>Ajouter un trajet</button>
          {/* Liste des trajets de la compagnie à afficher ici */}
          <div className="trips-list">
            <p>Aucun trajet pour l'instant.</p>
          </div>
        </div>
        <div className="dashboard-section">
          <h3>Statistiques</h3>
          <div className="stats-grid">
            <div className="stat-card">Trajets publiés : <b>0</b></div>
            <div className="stat-card">Réservations : <b>0</b></div>
            <div className="stat-card">Revenus : <b>0 FCFA</b></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
