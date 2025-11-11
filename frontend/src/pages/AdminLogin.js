import React, { useState } from 'react';

function AdminLogin({ onBack, onLogin, onRegister }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!phone || !password) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    setError('');
    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone: phone, mot_de_passe: password })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Erreur de connexion');
      }
      
      // Sauvegarder le token
      if (data.token) {
        localStorage.setItem('authToken', data.token);
      }
      
      onLogin && onLogin({ phone, password, admin: data.admin });
    } catch (err) {
      setError(err.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
    
          <header className="page-header">
      <button className="back-button" onClick={onBack}>Retour</button>
      <h2>Connexion Administrateur</h2>
          </header>
    <br/>
      <form className="admin-login-form" onSubmit={handleSubmit}>
        <label>Numéro de téléphone</label>
        <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Ex: 06 00 00 00 00" />
        <label>Mot de passe</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mot de passe" />
        {error && <div className="form-error">{error}</div>}
        <button type="submit" className="login-btn" disabled={loading}>
          {loading ? 'Connexion...' : 'Se connecter'}
        </button>
      </form>
      <div className="register-link">
        <span>Vous n'avez pas de compte ? </span>
        <button onClick={onRegister}>Inscrivez votre compagnie</button>
      </div>
    </div>
  );
}

export default AdminLogin;
