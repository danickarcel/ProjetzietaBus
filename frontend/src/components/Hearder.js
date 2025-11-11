import React, { useState } from 'react';
import { FaBars, FaBell, FaTimes } from 'react-icons/fa';

function Header({ onNavigate, notificationCount = 0 }) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-container-icon-button">
          <button className="icon-button menu-button" onClick={() => setShowMenu(!showMenu)}>
            <FaBars />
          </button>

          <div className="logo-section">
            <h1 className="app-title">ZietaBus</h1>
          </div>

          <div className="header-right-icons">
            <button 
              className="icon-button notification-button" 
              onClick={() => onNavigate('notifications')}
            >
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <FaBell />
                {notificationCount > 0 && (
                  <span className="notification-badge">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Menu latéral */}
        {showMenu && (
          <div className="side-menu-overlay" onClick={() => setShowMenu(false)}>
            <div className="side-menu" onClick={(e) => e.stopPropagation()}>
              <div className="menu-header">
                <button className="close-menu" onClick={() => setShowMenu(false)}>
                  <FaTimes />
                </button>
                <h3>Menu</h3>
              </div>
              <div className="menu-items">
                {!localStorage.getItem('authToken') ? (
                  <div className="menu-item" onClick={() => { onNavigate('login'); setShowMenu(false); }}>
                    <span>Se connecter</span>
                  </div>
                ) : (
                  <>
                    <div className="menu-item" onClick={() => { onNavigate('profile'); setShowMenu(false); }}>
                      <span>Mon Profil</span>
                    </div>
                    <div className="menu-item" onClick={() => { onNavigate('history'); setShowMenu(false); }}>
                      <span>Mes Réservations</span>
                    </div>
                    <div className="menu-item" onClick={() => { 
                      localStorage.removeItem('authToken'); 
                      localStorage.removeItem('user');
                      window.location.reload();
                    }}>
                      <span>Se déconnecter</span>
                    </div>
                  </>
                )}
                <div className="menu-divider"></div>
                <div className="menu-item" onClick={() => { onNavigate('admin-login'); setShowMenu(false); }}>
                  <span>Espace Admin</span>
                </div>
                <div className="menu-item" onClick={() => { onNavigate('company-register'); setShowMenu(false); }}>
                  <span>Inscrivez votre compagnie</span>
                </div>
              </div>
            </div>
          </div>
        )}

     
      </div>
    </header>
  );
}

export default Header;