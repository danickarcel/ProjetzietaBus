import React, { useState } from 'react';
import { FaArrowLeft, FaPhone, FaKey, FaCheckCircle, FaSpinner } from 'react-icons/fa';

function Login({ onBack, onLogin }) {
  const [step, setStep] = useState(1); // 1: téléphone, 2: code OTP
  const [telephone, setTelephone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [method, setMethod] = useState('');

  // Format du numéro de téléphone
  const formatPhone = (value) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.startsWith('242')) {
      return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
    }
    if (cleaned.startsWith('0')) {
      return `+242 ${cleaned.slice(1, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
    }
    return cleaned;
  };

  // Envoyer le code OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!telephone || telephone.replace(/\D/g, '').length < 9) {
      setError('Veuillez entrer un numéro de téléphone valide');
      return;
    }

    setLoading(true);
    try {
      const phoneNumber = telephone.replace(/\D/g, '');
      if (!phoneNumber.startsWith('242')) {
        const formatted = phoneNumber.startsWith('0') ? '242' + phoneNumber.slice(1) : '242' + phoneNumber;
      }

      const response = await fetch('http://localhost:5000/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone: phoneNumber })
      });

      const data = await response.json();

      if (response.ok) {
        setStep(2);
        setMethod(data.method || 'SMS');
        setMessage(`Code de vérification envoyé par ${data.method === 'whatsapp' ? 'WhatsApp' : 'SMS'}`);
        setCountdown(600); // 10 minutes en secondes
        startCountdown();
      } else {
        setError(data.error || 'Erreur lors de l\'envoi du code');
      }
    } catch (err) {
      console.error('Erreur:', err);
      setError('Erreur de connexion. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  // Démarrer le compte à rebours
  const startCountdown = () => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Vérifier le code OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!otpCode || otpCode.length !== 6) {
      setError('Veuillez entrer le code à 6 chiffres');
      return;
    }

    setLoading(true);
    try {
      let phoneNumber = telephone.replace(/\D/g, '');
      if (!phoneNumber.startsWith('242')) {
        phoneNumber = phoneNumber.startsWith('0') ? '242' + phoneNumber.slice(1) : '242' + phoneNumber;
      }

      const response = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telephone: phoneNumber,
          code: otpCode
        })
      });

      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setMessage('Connexion réussie !');
        setTimeout(() => {
          if (onLogin) onLogin(data.user);
          else window.location.reload();
        }, 500);
      } else {
        setError(data.error || 'Code invalide. Veuillez réessayer.');
      }
    } catch (err) {
      console.error('Erreur:', err);
      setError('Erreur de connexion. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  // Renvoyer le code
  const handleResendOTP = () => {
    if (countdown > 0) return;
    setStep(1);
    setOtpCode('');
    setError('');
    setMessage('');
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="login-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>{step === 1 ? 'Connexion' : 'Vérification'}</h2>
      </header>

      <div className="login-content">
        <div className="login-card">
          {step === 1 ? (
            <>
              <div className="login-header">
                <div className="login-icon">
                  <FaPhone />
                </div>
                <h3>Connectez-vous avec votre téléphone</h3>
                <p>Nous vous enverrons un code de vérification par WhatsApp ou SMS</p>
              </div>

              <form onSubmit={handleSendOTP} className="login-form">
                <div className="input-group">
                  <label className="input-label">Numéro de téléphone</label>
                  <div className="phone-input-wrapper">
                    <span className="phone-prefix">+242</span>
                    <input
                      type="tel"
                      className="phone-input"
                      placeholder="05 123 45 67"
                      value={telephone}
                      onChange={(e) => setTelephone(formatPhone(e.target.value))}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {error && <div className="error-message">{error}</div>}
                {message && <div className="success-message">{message}</div>}

                <button
                  type="submit"
                  className="login-button"
                  disabled={loading || !telephone}
                >
                  {loading ? (
                    <>
                      <FaSpinner className="spinner" />
                      Envoi en cours...
                    </>
                  ) : (
                    <>
                      Envoyer le code
                      <FaKey />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="login-header">
                <div className="login-icon success">
                  <FaCheckCircle />
                </div>
                <h3>Code de vérification envoyé</h3>
                <p>
                  Nous avons envoyé un code à 6 chiffres par <strong>{method === 'whatsapp' ? 'WhatsApp' : 'SMS'}</strong>
                  <br />
                  au numéro <strong>{telephone}</strong>
                </p>
              </div>

              <form onSubmit={handleVerifyOTP} className="login-form">
                <div className="input-group">
                  <label className="input-label">Code de vérification</label>
                  <input
                    type="text"
                    className="otp-input"
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setOtpCode(value);
                    }}
                    maxLength="6"
                    required
                    disabled={loading}
                    autoFocus
                  />
                  <div className="otp-hint">
                    Entrez le code à 6 chiffres reçu
                  </div>
                </div>

                {countdown > 0 && (
                  <div className="countdown">
                    Vous pourrez demander un nouveau code dans {formatTime(countdown)}
                  </div>
                )}

                {error && <div className="error-message">{error}</div>}
                {message && <div className="success-message">{message}</div>}

                <button
                  type="submit"
                  className="login-button"
                  disabled={loading || otpCode.length !== 6}
                >
                  {loading ? (
                    <>
                      <FaSpinner className="spinner" />
                      Vérification...
                    </>
                  ) : (
                    'Vérifier le code'
                  )}
                </button>

                <button
                  type="button"
                  className="resend-button"
                  onClick={handleResendOTP}
                  disabled={countdown > 0}
                >
                  {countdown > 0 ? (
                    `Renvoyer le code (${formatTime(countdown)})`
                  ) : (
                    'Renvoyer le code'
                  )}
                </button>

                <button
                  type="button"
                  className="back-to-phone-button"
                  onClick={() => {
                    setStep(1);
                    setOtpCode('');
                    setError('');
                    setMessage('');
                    setCountdown(0);
                  }}
                >
                  Modifier le numéro de téléphone
                </button>
              </form>
            </>
          )}
        </div>

        <div className="login-footer">
          <p>
            En vous connectant, vous acceptez nos{' '}
            <a href="#terms">Conditions d'utilisation</a> et notre{' '}
            <a href="#privacy">Politique de confidentialité</a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;

