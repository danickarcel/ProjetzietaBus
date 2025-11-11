import React, { useState } from 'react';

function CompanyRegister({ onBack, onConfirm }) {
  // Étape 1 : infos admin, Étape 2 : infos compagnie, Étape 3 : confirmation
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    adminName: '', phone: '', password: '', confirm: '',
    companyName: '', status: '', rccm: '', address: '', country: '',
    extra: '', zone: '', role: '',
  });
  const [logo, setLogo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => setForm(f => ({ ...f, [field]: value }));
  const next = () => setStep(s => s + 1);
  const prev = () => setStep(s => s - 1);

  const submitRegistration = async () => {
    try {
      setSubmitting(true);
      setError('');

      // Validation minimale
      if (!form.companyName || !form.status || !form.rccm) {
        setError('Veuillez renseigner les informations de la compagnie');
        setSubmitting(false);
        return;
      }

      const fd = new FormData();
      fd.append('nom', form.companyName);
      fd.append('statut_juridique', form.status);
      fd.append('num_RCCM', form.rccm);
      fd.append('adresse_siege_social', form.address || '');
      fd.append('pays_ville', form.country || '');
      if (logo) fd.append('logo', logo);

      // adminData - Envoyer les champs individuellement pour que le backend puisse les parser
      if (form.phone && form.password && form.adminName) {
        const phoneNumber = form.phone.replace(/\D/g, '');
        const formattedPhone = phoneNumber.startsWith('0') ? '242' + phoneNumber.slice(1) : 
                               phoneNumber.startsWith('242') ? phoneNumber : '242' + phoneNumber;
        
        fd.append('adminName', form.adminName);
        fd.append('phone', formattedPhone);
        fd.append('password', form.password);
        
        // Envoyer aussi comme JSON string pour compatibilité
        fd.append('adminData', JSON.stringify({
          nom: form.adminName,
          prénom: form.adminName,
          téléphone: formattedPhone,
          Mot_de_passe: form.password,
          date_naissance: '1990-01-01',
          lieu_naissance: form.country || ''
        }));
      }

      const res = await fetch('http://localhost:5000/api/auth/register-company', {
        method: 'POST',
        body: fd
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur enregistrement compagnie');

      onConfirm && onConfirm(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="company-register-page">

          <header className="page-header">
      <button className="back-button" onClick={onBack}>Retour</button>
      <h2>Inscription Compagnie</h2>
          </header>
    <br/>

      {step === 1 && (
        <div className="register-step">
          <h3>Créer votre compte Administrateur</h3>
          <input placeholder="Nom de l'administrateur..." value={form.adminName} onChange={e => handleChange('adminName', e.target.value)} />
          <input placeholder="Téléphone..." value={form.phone} onChange={e => handleChange('phone', e.target.value)} />
          <input type="password" placeholder="Mot de passe..." value={form.password} onChange={e => handleChange('password', e.target.value)} />
          <input type="password" placeholder="Confirmez..." value={form.confirm} onChange={e => handleChange('confirm', e.target.value)} />
          <button onClick={next}>Suivant</button>
        </div>
      )}
      {step === 2 && (
        <div className="register-step">
          <h3>Inscrivez votre compagnie</h3>
          <input placeholder="Nom légal de la compagnie..." value={form.companyName} onChange={e => handleChange('companyName', e.target.value)} />
          <input placeholder="Statut juridique..." value={form.status} onChange={e => handleChange('status', e.target.value)} />
          <input placeholder="Numéro RCCM..." value={form.rccm} onChange={e => handleChange('rccm', e.target.value)} />
          <input placeholder="Adresse du siège social..." value={form.address} onChange={e => handleChange('address', e.target.value)} />
          <input placeholder="Pays, ville..." value={form.country} onChange={e => handleChange('country', e.target.value)} />
          <div className="file-field">
            <label>Logo de la compagnie (PNG/JPG)</label>
            <input type="file" accept="image/*" onChange={e => setLogo(e.target.files && e.target.files[0])} />
          </div>
          <button onClick={prev}>Retour</button>
          <button onClick={next}>Suivant</button>
        </div>
      )}
      {step === 3 && (
        <div className="register-step">
          <h3>Infos supplémentaires</h3>
          <input placeholder="Nombre d'agences..." value={form.extra} onChange={e => handleChange('extra', e.target.value)} />
          <input placeholder="Zone d'intervention..." value={form.zone} onChange={e => handleChange('zone', e.target.value)} />
          <input placeholder="Rôle de l'administrateur..." value={form.role} onChange={e => handleChange('role', e.target.value)} />
          <button onClick={prev}>Retour</button>
          <button disabled={submitting} onClick={submitRegistration}>{submitting ? 'Envoi...' : 'Soumettre l’inscription'}</button>
          {error && <div className="form-error">{error}</div>}
        </div>
      )}
      {step === 4 && (
        <div className="register-step">
          <h3>Questions de sécurité</h3>
          <button onClick={onConfirm}>Contactez le centre opérationnel</button>
          <button onClick={onConfirm}>Confirmer</button>
        </div>
      )}
    </div>
  );
}

export default CompanyRegister;
