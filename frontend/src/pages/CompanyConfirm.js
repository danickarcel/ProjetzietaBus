import React from 'react';

function CompanyConfirm({ onBack, onConfirm }) {
  return (
    <div className="company-confirm-page">
      <button className="back-button" onClick={onBack}>Retour</button>
      <h2>Vérification par le centre opérationnel</h2>
      <p>Pour finaliser l'inscription de votre compagnie, contactez le centre opérationnel ZietaBus pour vérification de votre identité légale.</p>
      <button className="confirm-btn" onClick={onConfirm}>Contacter le centre opérationnel</button>
      <button className="confirm-btn" onClick={onConfirm}>Confirmer</button>
    </div>
  );
}

export default CompanyConfirm;