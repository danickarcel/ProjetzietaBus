import React from 'react';
import { FaHome, FaSearch, FaHistory, FaUser } from 'react-icons/fa';

function Navigation({ active, onNavigate }) {
  return (
    <nav className="bottom-nav">
      <div className={`nav-item ${active === 'home' ? 'active' : ''}`}
        onClick={() => onNavigate('home')}>
        <div className="nav-icon"><FaHome /></div>
        <span className="nav-text">Accueil</span>
      </div>
      
      <div className={`nav-item ${active === 'search' ? 'active' : ''}`}
        onClick={() => onNavigate('search')}>
        <div className="nav-icon"><FaSearch /></div>
        <span className="nav-text">Rechercher</span>
      </div>
      
      <div className={`nav-item ${active === 'history' ? 'active' : ''}`}
        onClick={() => onNavigate('history')}>
        <div className="nav-icon"><FaHistory /></div>
        <span className="nav-text">Historiques</span>
      </div>

      
      <div className={`nav-item ${active === 'profile' ? 'active' : ''}`}
        onClick={() => onNavigate('profile')}>
        <div className="nav-icon"><FaUser /></div>
        <span className="nav-text">Profil</span>
      </div>
    </nav>
  );
}

export default Navigation;