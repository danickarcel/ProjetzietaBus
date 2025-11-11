import React, { useEffect, useState } from 'react';
import { FaArrowLeft, FaChartBar, FaDownload } from 'react-icons/fa';
import { adminService } from '../services/api.js';

function AdminReports({ onBack }) {
  const [stats, setStats] = useState({ reservationsToday: 0, revenueToday: 0, totalReservations: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminService.getDashboardStats();
      setStats(res || {});
    } catch (e) {
      setError(e.message || 'Erreur chargement statistiques');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const exportReport = async () => {
    try {
      await adminService.generateReport({ type: 'daily' });
      alert('Rapport généré (stub)');
    } catch (e) {
      setError(e.message || 'Erreur génération rapport');
    }
  };

  return (
    <div className="admin-reports-page">
      <header className="page-header">
        <button className="back-button" onClick={onBack}><FaArrowLeft />Retour</button>
        <h2>Rapports & Statistiques</h2>
        <button className="add-trip-btn" onClick={exportReport}><FaDownload /> Exporter</button>
      </header>

      <div className="admin-dashboard-page">
        <div className="dashboard-content">
          {error && <div className="form-error">{error}</div>}

          <div className="dashboard-section">
            <h3><FaChartBar /> Statistiques du jour</h3>
            {loading ? (
              <div>Chargement...</div>
            ) : (
              <div className="stats-grid">
                <div className="stat-card">Réservations aujourd'hui: <b>{stats.reservationsToday || 0}</b></div>
                <div className="stat-card">Revenus aujourd'hui: <b>{(stats.revenueToday || 0).toLocaleString()} FCFA</b></div>
                <div className="stat-card">Total réservations: <b>{stats.totalReservations || 0}</b></div>
              </div>
            )}
          </div>

          <div className="dashboard-section">
            <h3>Historique des rapports</h3>
            <div className="no-results">Aucun rapport généré pour le moment.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminReports;
