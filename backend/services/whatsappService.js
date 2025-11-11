// Service d'envoi de tickets par WhatsApp/SMS
const pool = require('../db');
const QRCode = require('qrcode');

// Vérifier si un numéro a WhatsApp
async function checkWhatsApp(telephone) {
  const cleaned = telephone.replace(/\s+/g, '').replace(/^\+/, '');
  return cleaned.startsWith('242') || cleaned.startsWith('00242');
}

// Envoyer un ticket par WhatsApp
async function sendTicketWhatsApp(telephone, ticketData) {
  // TODO: Intégrer avec API WhatsApp Business
  // Pour l'instant, simulation
  const message = `
🎫 VOTRE TICKET ZIETABUS

Numéro de réservation: ${ticketData.num_reservation}
Trajet: ${ticketData.ville_depart} → ${ticketData.ville_arrivee}
Date: ${ticketData.date}
Heure départ: ${ticketData.heure_depart}
Passager: ${ticketData.nom_passager}
Prix: ${ticketData.prix} FCFA

Votre QR Code est disponible dans l'application.
Conservez ce ticket pour l'embarquement.

Merci d'avoir voyagé avec ZietaBus! 🚌
  `;
  
  console.log(`[WHATSAPP] Ticket envoyé à ${telephone}`);
  console.log(message);
  
  return { success: true, method: 'whatsapp' };
}

// Envoyer un ticket par SMS
async function sendTicketSMS(telephone, ticketData) {
  // TODO: Intégrer avec API SMS
  const message = `ZietaBus: Reservation ${ticketData.num_reservation}. ${ticketData.ville_depart} → ${ticketData.ville_arrivee} le ${ticketData.date} à ${ticketData.heure_depart}. Consultez l'app pour votre QR code.`;
  
  console.log(`[SMS] Ticket envoyé à ${telephone}`);
  console.log(message);
  
  return { success: true, method: 'sms' };
}

// Envoyer un ticket après paiement confirmé
async function sendTicketAfterPayment(reservationId) {
  try {
    // Récupérer les infos de la réservation
    const [reservations] = await pool.promise().query(
      `SELECT r.*, t.ville_départ, t.ville_arrivée, t.date, t.heure_départ, t.heure_arrivée, 
              c.téléphone, c.has_whatsapp
       FROM reservation r
       JOIN trajet t ON r.id_trajet = t.id_trajet
       JOIN client c ON r.id_client = c.id_client
       WHERE r.Id_reservation = ?`,
      [reservationId]
    );
    
    if (reservations.length === 0) {
      throw new Error('Réservation non trouvée');
    }
    
    const reservation = reservations[0];
    
    // Préparer les données du ticket
    const ticketData = {
      num_reservation: reservation.num_reservation,
      ville_depart: reservation.ville_départ,
      ville_arrivee: reservation.ville_arrivée,
      date: reservation.date,
      heure_depart: reservation.heure_départ,
      nom_passager: reservation.nom_passager,
      prix: reservation.prix
    };
    
    // Envoyer selon la méthode disponible
    if (reservation.has_whatsapp) {
      return await sendTicketWhatsApp(reservation.téléphone, ticketData);
    } else {
      return await sendTicketSMS(reservation.téléphone, ticketData);
    }
  } catch (error) {
    console.error('Erreur envoi ticket:', error);
    throw error;
  }
}

module.exports = {
  sendTicketAfterPayment,
  checkWhatsApp,
  sendTicketWhatsApp,
  sendTicketSMS
};

