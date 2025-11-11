// Services de paiement professionnels
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'https://api.zietabus.com';

// Configuration des APIs de paiement
const PAYMENT_CONFIG = {
  mtn: {
    baseUrl: 'https://sandbox.momodeveloper.mtn.com',
    subscriptionKey: process.env.REACT_APP_MTN_SUBSCRIPTION_KEY,
    apiUserId: process.env.REACT_APP_MTN_API_USER_ID,
    environment: 'mtncongo'
  },
  airtel: {
    // baseUrl: '', https://openapi.airtel.africa
    clientId: process.env.REACT_APP_AIRTEL_CLIENT_ID,
    clientSecret: process.env.REACT_APP_AIRTEL_CLIENT_SECRET,
    environment: 'production'
  },
  stripe: {
    publishableKey: process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY,
    secretKey: process.env.REACT_APP_STRIPE_SECRET_KEY
  }
};

// Service MTN Mobile Money
export const mtnMobileMoneyPayment = async (paymentData) => {
  try {
    const { amount, phoneNumber, currency = 'XAF', reference } = paymentData;

    // 1. Obtenir le token d'accès
    const authResponse = await fetch(`${PAYMENT_CONFIG.mtn.baseUrl}/collection/token/`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${PAYMENT_CONFIG.mtn.apiUserId}:`)}`,
        'Ocp-Apim-Subscription-Key': PAYMENT_CONFIG.mtn.subscriptionKey
      }
    });

    if (!authResponse.ok) {
      throw new Error('Erreur authentification MTN');
    }

    const { access_token } = await authResponse.json();

    // 2. Créer la demande de paiement
    const paymentRequest = {
      amount: amount.toString(),
      currency,
      externalId: reference,
      payer: {
        partyIdType: 'MSISDN',
        partyId: phoneNumber.replace(/\s+/g, '') // Format: 242061234567
      },
      payerMessage: `Paiement ZietaBus - ${reference}`,
      payeeNote: 'Réservation de billet de bus'
    };

    const paymentResponse = await fetch(`${PAYMENT_CONFIG.mtn.baseUrl}/collection/v1_0/requesttopay`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'X-Target-Environment': PAYMENT_CONFIG.mtn.environment,
        'Content-Type': 'application/json',
        'Ocp-Apim-Subscription-Key': PAYMENT_CONFIG.mtn.subscriptionKey,
        'X-Reference-Id': reference
      },
      body: JSON.stringify(paymentRequest)
    });

    if (!paymentResponse.ok) {
      throw new Error('Erreur demande de paiement MTN');
    }

    // 3. Vérifier le statut du paiement
    const checkPaymentStatus = async () => {
      const statusResponse = await fetch(`${PAYMENT_CONFIG.mtn.baseUrl}/collection/v1_0/requesttopay/${reference}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${access_token}`,
          'X-Target-Environment': PAYMENT_CONFIG.mtn.environment,
          'Ocp-Apim-Subscription-Key': PAYMENT_CONFIG.mtn.subscriptionKey
        }
      });

      if (statusResponse.ok) {
        const statusData = await statusResponse.json();
        return statusData;
      }
      return null;
    };

    // Polling pour vérifier le statut
    let attempts = 0;
    const maxAttempts = 30; // 2.5 minutes max

    while (attempts < maxAttempts) {
      const status = await checkPaymentStatus();
      
      if (status?.status === 'SUCCESSFUL') {
        return {
          success: true,
          transactionId: status.financialTransactionId,
          reference: reference,
          amount: amount,
          method: 'mtn_momo',
          timestamp: new Date().toISOString()
        };
      } else if (status?.status === 'FAILED') {
        throw new Error('Paiement refusé par MTN Mobile Money');
      }

      // Attendre 5 secondes avant de revérifier
      await new Promise(resolve => setTimeout(resolve, 5000));
      attempts++;
    }

    throw new Error('Timeout - Paiement non confirmé');

  } catch (error) {
    console.error('Erreur paiement MTN:', error);
    throw new Error(`Échec paiement MTN: ${error.message}`);
  }
};

// Service Airtel Money
export const airtelMoneyPayment = async (paymentData) => {
  try {
    const { amount, phoneNumber, currency = 'XAF', reference } = paymentData;

    // 1. Obtenir le token d'accès Airtel
    const authResponse = await fetch(`${PAYMENT_CONFIG.airtel.baseUrl}/auth/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(`${PAYMENT_CONFIG.airtel.clientId}:${PAYMENT_CONFIG.airtel.clientSecret}`)}`
      },
      body: JSON.stringify({
        grant_type: 'client_credentials'
      })
    });

    if (!authResponse.ok) {
      throw new Error('Erreur authentification Airtel');
    }

    const { access_token } = await authResponse.json();

    // 2. Initier le paiement Airtel Money
    const paymentRequest = {
      amount: {
        currency,
        value: amount.toString()
      },
      reference: reference,
      subscriber: {
        country: 'CG',
        currency: 'XAF',
        msisdn: phoneNumber.replace(/\s+/g, '')
      },
      transaction: {
        id: reference,
        amount: amount.toString(),
        country: 'CG',
        currency: 'XAF'
      }
    };

    const paymentResponse = await fetch(`${PAYMENT_CONFIG.airtel.baseUrl}/merchant/v1/payments/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
        'X-Country': 'CG',
        'X-Currency': 'XAF'
      },
      body: JSON.stringify(paymentRequest)
    });

    if (!paymentResponse.ok) {
      throw new Error('Erreur demande de paiement Airtel');
    }

    const paymentResult = await paymentResponse.json();

    if (paymentResult.data.status === 'TS') {
      return {
        success: true,
        transactionId: paymentResult.data.transaction.id,
        reference: reference,
        amount: amount,
        method: 'airtel_money',
        timestamp: new Date().toISOString()
      };
    } else {
      throw new Error(`Paiement Airtel échoué: ${paymentResult.data.status}`);
    }

  } catch (error) {
    console.error('Erreur paiement Airtel:', error);
    throw new Error(`Échec paiement Airtel: ${error.message}`);
  }
};

// Service Stripe (Cartes bancaires)
export const stripeCardPayment = async (paymentData) => {
  try {
    const { amount, cardInfo, currency = 'xaf', reference } = paymentData;

    // 1. Créer un Payment Intent avec Stripe
    const paymentIntentResponse = await fetch(`${API_BASE_URL}/api/payments/create-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100), // Stripe utilise les centimes
        currency,
        metadata: {
          reference,
          service: 'zietabus'
        }
      })
    });

    if (!paymentIntentResponse.ok) {
      throw new Error('Erreur création intent Stripe');
    }

    const { client_secret } = await paymentIntentResponse.json();

    // 2. Confirmer le paiement côté frontend avec Stripe.js
    // (À implémenter avec le SDK Stripe)
    
    return {
      success: true,
      transactionId: `stripe_${reference}`,
      reference: reference,
      amount: amount,
      method: 'stripe_card',
      timestamp: new Date().toISOString(),
      clientSecret: client_secret
    };

  } catch (error) {
    console.error('Erreur paiement Stripe:', error);
    throw new Error(`Échec paiement carte: ${error.message}`);
  }
};

// Service principal de paiement (utilise maintenant le backend)
export const processPayment = async (method, paymentData) => {
  try {
    // Initier le paiement côté backend (qui gère maintenant tout)
    const initiateResponse = await fetch('http://localhost:5000/api/payments/initiate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        reservationId: paymentData.reservationId,
        amount: paymentData.amount,
        method: method,
        phoneNumber: paymentData.phoneNumber,
        cardInfo: paymentData.cardInfo
      })
    });

    if (!initiateResponse.ok) {
      const errorData = await initiateResponse.json();
      throw new Error(errorData.error || 'Erreur lors de l\'initiation du paiement');
    }

    const paymentInit = await initiateResponse.json();

    // Pour MTN et Airtel, le backend initie le paiement et on attend la confirmation
    // Pour Stripe, on doit gérer côté frontend avec Stripe.js
    if (method === 'card' && paymentInit.clientSecret) {
      // Stripe nécessite une gestion côté frontend avec Stripe.js
      // Le client_secret est retourné par le backend
      return {
        success: true,
        clientSecret: paymentInit.clientSecret,
        paymentIntentId: paymentInit.paymentIntentId,
        paymentId: paymentInit.paymentId,
        reference: paymentInit.reference,
        method: 'stripe_card',
        requiresConfirmation: true // Indique qu'il faut confirmer avec Stripe.js
      };
    }

    // Pour MTN et Airtel, le backend a initié le paiement
    // On peut vérifier le statut périodiquement ou attendre le webhook
    if (paymentInit.status === 'pending' || paymentInit.status === 'success') {
      return {
        success: paymentInit.status === 'success',
        paymentId: paymentInit.paymentId,
        reference: paymentInit.reference,
        status: paymentInit.status,
        method: method === 'mtn' ? 'mtn_momo' : 'airtel_money',
        message: paymentInit.message || 'Paiement en attente de confirmation'
      };
    }

    return paymentInit;
  } catch (error) {
    console.error('Erreur paiement:', error);
    throw error;
  }
};

// Vérifier le statut d'un paiement
export const checkPaymentStatus = async (paymentId) => {
  try {
    const response = await fetch(`http://localhost:5000/api/payments/${paymentId}/status`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la vérification du statut');
    }

    return await response.json();
  } catch (error) {
    console.error('Erreur vérification statut:', error);
    throw error;
  }
};