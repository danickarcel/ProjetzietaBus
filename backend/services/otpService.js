// Service OTP pour authentification par code WhatsApp/SMS
const pool = require('../db');

// Générer un code OTP aléatoire
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Vérifier si un numéro a WhatsApp (simulation - à remplacer par API WhatsApp Business)
async function checkWhatsApp(telephone) {
  // Simulation: considérer que tous les numéros congolais ont WhatsApp
  const cleaned = telephone.replace(/\s+/g, '').replace(/^\+/, '');
  return cleaned.startsWith('242') || cleaned.startsWith('00242');
}

// Envoyer code OTP par WhatsApp (simulation)
async function sendOTPWhatsApp(telephone, code) {
  // TODO: Intégrer avec API WhatsApp Business
  console.log(`[WHATSAPP] Code OTP ${code} envoyé à ${telephone}`);
  return { success: true, method: 'whatsapp' };
}

// Envoyer code OTP par SMS (simulation)
async function sendOTPSMS(telephone, code) {
  // TODO: Intégrer avec API SMS (Twilio, etc.)
  console.log(`[SMS] Code OTP ${code} envoyé à ${telephone}`);
  return { success: true, method: 'sms' };
}

// Créer et envoyer un code OTP
async function createAndSendOTP(telephone, type = 'login') {
  try {
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60000); // 10 minutes
    
    // Nettoyer anciens codes non utilisés
    await pool.promise().query(
      'DELETE FROM otp_codes WHERE téléphone = ? AND (utilisé = TRUE OR expires_at < NOW())',
      [telephone]
    );
    
    // Vérifier si WhatsApp disponible
    const hasWhatsApp = await checkWhatsApp(telephone);
    
    // Insérer le code
    await pool.promise().query(
      'INSERT INTO otp_codes (téléphone, code, type, expires_at) VALUES (?, ?, ?, ?)',
      [telephone, code, type, expiresAt]
    );
    
    // Envoyer le code
    let result;
    if (hasWhatsApp) {
      result = await sendOTPWhatsApp(telephone, code);
    } else {
      result = await sendOTPSMS(telephone, code);
    }
    
    return {
      success: true,
      method: result.method,
      expiresIn: 600, // 10 minutes en secondes
      message: `Code de vérification envoyé par ${result.method === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
    };
  } catch (error) {
    console.error('Erreur création OTP:', error);
    throw new Error('Erreur lors de l\'envoi du code de vérification');
  }
}

// Vérifier un code OTP
async function verifyOTP(telephone, code) {
  try {
    const [codes] = await pool.promise().query(
      'SELECT * FROM otp_codes WHERE téléphone = ? AND code = ? AND utilisé = FALSE AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [telephone, code]
    );
    
    if (codes.length === 0) {
      return { valid: false, error: 'Code invalide ou expiré' };
    }
    
    // Marquer comme utilisé
    await pool.promise().query(
      'UPDATE otp_codes SET utilisé = TRUE WHERE id = ?',
      [codes[0].id]
    );
    
    return { valid: true };
  } catch (error) {
    console.error('Erreur vérification OTP:', error);
    return { valid: false, error: 'Erreur lors de la vérification' };
  }
}

module.exports = {
  createAndSendOTP,
  verifyOTP,
  checkWhatsApp
};

