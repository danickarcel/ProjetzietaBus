// Services de paiement réels pour production
const https = require('https');
const crypto = require('crypto');

// Configuration depuis les variables d'environnement
const PAYMENT_CONFIG = {
  mtn: {
    baseUrl: process.env.MTN_BASE_URL || 'https://sandbox.momodeveloper.mtn.com',
    subscriptionKey: process.env.MTN_SUBSCRIPTION_KEY,
    apiUserId: process.env.MTN_API_USER_ID,
    apiKey: process.env.MTN_API_KEY,
    environment: process.env.MTN_ENVIRONMENT || 'mtncongo',
    callbackHost: process.env.MTN_CALLBACK_HOST || 'https://api.zietabus.com'
  },
  airtel: {
    baseUrl: process.env.AIRTEL_BASE_URL || 'https://openapiuat.airtel.africa',
    clientId: process.env.AIRTEL_CLIENT_ID,
    clientSecret: process.env.AIRTEL_CLIENT_SECRET,
    environment: process.env.AIRTEL_ENVIRONMENT || 'production',
    country: process.env.AIRTEL_COUNTRY || 'CG',
    currency: process.env.AIRTEL_CURRENCY || 'XAF'
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    currency: process.env.STRIPE_CURRENCY || 'xaf'
  }
};

// ============================================
// SERVICE MTN MOBILE MONEY
// ============================================

let mtnAccessToken = null;
let mtnTokenExpiry = null;

/**
 * Obtenir le token d'accès MTN (avec cache)
 */
async function getMTNAccessToken() {
  // Vérifier si le token est encore valide
  if (mtnAccessToken && mtnTokenExpiry && Date.now() < mtnTokenExpiry) {
    return mtnAccessToken;
  }

  return new Promise((resolve, reject) => {
    const authString = Buffer.from(`${PAYMENT_CONFIG.mtn.apiUserId}:${PAYMENT_CONFIG.mtn.apiKey}`).toString('base64');
    
    const options = {
      hostname: PAYMENT_CONFIG.mtn.baseUrl.replace('https://', '').replace('http://', ''),
      path: '/collection/token/',
      method: 'POST',
      headers: {
        'Authorization': `Basic ${authString}`,
        'Ocp-Apim-Subscription-Key': PAYMENT_CONFIG.mtn.subscriptionKey,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          try {
            const response = JSON.parse(data);
            mtnAccessToken = response.access_token;
            // Token valide pour 1 heure (par défaut MTN)
            mtnTokenExpiry = Date.now() + (3600 * 1000);
            resolve(mtnAccessToken);
          } catch (err) {
            reject(new Error('Erreur parsing token MTN: ' + err.message));
          }
        } else {
          reject(new Error(`Erreur authentification MTN: ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(new Error('Erreur réseau MTN: ' + err.message));
    });

    req.end();
  });
}

/**
 * Initier un paiement MTN Mobile Money
 */
async function initiateMTNPayment(paymentData) {
  try {
    const { amount, phoneNumber, currency = 'XAF', reference, externalId } = paymentData;
    
    const accessToken = await getMTNAccessToken();
    
    // Formater le numéro de téléphone (supprimer espaces, ajouter indicatif si nécessaire)
    let formattedPhone = phoneNumber.replace(/\s+/g, '');
    if (!formattedPhone.startsWith('242')) {
      formattedPhone = '242' + formattedPhone;
    }

    const paymentRequest = {
      amount: amount.toString(),
      currency: currency,
      externalId: externalId || reference,
      payer: {
        partyIdType: 'MSISDN',
        partyId: formattedPhone
      },
      payerMessage: `Paiement ZietaBus - ${reference}`,
      payeeNote: 'Réservation de billet de bus'
    };

    return new Promise((resolve, reject) => {
      const hostname = PAYMENT_CONFIG.mtn.baseUrl.replace('https://', '').replace('http://', '');
      const options = {
        hostname: hostname,
        path: `/collection/v1_0/requesttopay`,
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-Target-Environment': PAYMENT_CONFIG.mtn.environment,
          'Content-Type': 'application/json',
          'Ocp-Apim-Subscription-Key': PAYMENT_CONFIG.mtn.subscriptionKey,
          'X-Reference-Id': reference
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          if (res.statusCode === 202) {
            // 202 = Paiement initié avec succès
            resolve({
              success: true,
              reference: reference,
              status: 'pending',
              message: 'Paiement initié, en attente de confirmation'
            });
          } else {
            try {
              const error = JSON.parse(data);
              reject(new Error(error.message || `Erreur MTN: ${res.statusCode}`));
            } catch {
              reject(new Error(`Erreur MTN: ${res.statusCode} - ${data}`));
            }
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error('Erreur réseau MTN: ' + err.message));
      });

      req.write(JSON.stringify(paymentRequest));
      req.end();
    });
  } catch (error) {
    throw new Error(`Erreur initiation paiement MTN: ${error.message}`);
  }
}

/**
 * Vérifier le statut d'un paiement MTN
 */
async function checkMTNPaymentStatus(reference) {
  try {
    const accessToken = await getMTNAccessToken();
    
    return new Promise((resolve, reject) => {
      const hostname = PAYMENT_CONFIG.mtn.baseUrl.replace('https://', '').replace('http://', '');
      const options = {
        hostname: hostname,
        path: `/collection/v1_0/requesttopay/${reference}`,
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-Target-Environment': PAYMENT_CONFIG.mtn.environment,
          'Ocp-Apim-Subscription-Key': PAYMENT_CONFIG.mtn.subscriptionKey
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          if (res.statusCode === 200) {
            try {
              const result = JSON.parse(data);
              resolve({
                status: result.status,
                transactionId: result.financialTransactionId,
                amount: result.amount,
                currency: result.currency,
                payer: result.payer
              });
            } catch (err) {
              reject(new Error('Erreur parsing réponse MTN: ' + err.message));
            }
          } else {
            reject(new Error(`Erreur vérification MTN: ${res.statusCode} - ${data}`));
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error('Erreur réseau MTN: ' + err.message));
      });

      req.end();
    });
  } catch (error) {
    throw new Error(`Erreur vérification paiement MTN: ${error.message}`);
  }
}

// ============================================
// SERVICE AIRTEL MONEY
// ============================================

let airtelAccessToken = null;
let airtelTokenExpiry = null;

/**
 * Obtenir le token d'accès Airtel
 */
async function getAirtelAccessToken() {
  if (airtelAccessToken && airtelTokenExpiry && Date.now() < airtelTokenExpiry) {
    return airtelAccessToken;
  }

  return new Promise((resolve, reject) => {
    const authString = Buffer.from(`${PAYMENT_CONFIG.airtel.clientId}:${PAYMENT_CONFIG.airtel.clientSecret}`).toString('base64');
    const hostname = PAYMENT_CONFIG.airtel.baseUrl.replace('https://', '').replace('http://', '');
    
    const options = {
      hostname: hostname,
      path: '/auth/oauth2/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const response = JSON.parse(data);
            airtelAccessToken = response.access_token;
            airtelTokenExpiry = Date.now() + ((response.expires_in || 3600) * 1000);
            resolve(airtelAccessToken);
          } catch (err) {
            reject(new Error('Erreur parsing token Airtel: ' + err.message));
          }
        } else {
          reject(new Error(`Erreur authentification Airtel: ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(new Error('Erreur réseau Airtel: ' + err.message));
    });

    req.write(JSON.stringify({ grant_type: 'client_credentials' }));
    req.end();
  });
}

/**
 * Initier un paiement Airtel Money
 */
async function initiateAirtelPayment(paymentData) {
  try {
    const { amount, phoneNumber, currency = 'XAF', reference } = paymentData;
    
    const accessToken = await getAirtelAccessToken();
    
    let formattedPhone = phoneNumber.replace(/\s+/g, '');
    if (!formattedPhone.startsWith('242')) {
      formattedPhone = '242' + formattedPhone;
    }

    const paymentRequest = {
      amount: {
        currency: currency,
        value: amount.toString()
      },
      reference: reference,
      subscriber: {
        country: PAYMENT_CONFIG.airtel.country,
        currency: currency,
        msisdn: formattedPhone
      },
      transaction: {
        id: reference,
        amount: amount.toString(),
        country: PAYMENT_CONFIG.airtel.country,
        currency: currency
      }
    };

    return new Promise((resolve, reject) => {
      const hostname = PAYMENT_CONFIG.airtel.baseUrl.replace('https://', '').replace('http://', '');
      const options = {
        hostname: hostname,
        path: '/merchant/v1/payments/',
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Country': PAYMENT_CONFIG.airtel.country,
          'X-Currency': currency
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          if (res.statusCode === 200 || res.statusCode === 201) {
            try {
              const result = JSON.parse(data);
              if (result.data && result.data.status === 'TS') {
                resolve({
                  success: true,
                  reference: reference,
                  transactionId: result.data.transaction?.id,
                  status: 'success',
                  message: 'Paiement Airtel réussi'
                });
              } else {
                resolve({
                  success: false,
                  reference: reference,
                  status: result.data?.status || 'pending',
                  message: 'Paiement en attente de confirmation'
                });
              }
            } catch (err) {
              reject(new Error('Erreur parsing réponse Airtel: ' + err.message));
            }
          } else {
            reject(new Error(`Erreur paiement Airtel: ${res.statusCode} - ${data}`));
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error('Erreur réseau Airtel: ' + err.message));
      });

      req.write(JSON.stringify(paymentRequest));
      req.end();
    });
  } catch (error) {
    throw new Error(`Erreur initiation paiement Airtel: ${error.message}`);
  }
}

// ============================================
// SERVICE STRIPE
// ============================================

/**
 * Créer un Payment Intent Stripe
 */
async function createStripePaymentIntent(paymentData) {
  try {
    const stripe = require('stripe')(PAYMENT_CONFIG.stripe.secretKey);
    const { amount, currency = 'xaf', metadata = {} } = paymentData;
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe utilise les centimes
      currency: currency.toLowerCase(),
      metadata: metadata,
      automatic_payment_methods: {
        enabled: true
      }
    });

    return {
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      status: paymentIntent.status
    };
  } catch (error) {
    throw new Error(`Erreur création Payment Intent Stripe: ${error.message}`);
  }
}

/**
 * Vérifier le statut d'un Payment Intent Stripe
 */
async function checkStripePaymentStatus(paymentIntentId) {
  try {
    const stripe = require('stripe')(PAYMENT_CONFIG.stripe.secretKey);
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    return {
      status: paymentIntent.status,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
      transactionId: paymentIntent.id,
      metadata: paymentIntent.metadata
    };
  } catch (error) {
    throw new Error(`Erreur vérification Stripe: ${error.message}`);
  }
}

/**
 * Vérifier la signature du webhook Stripe
 */
function verifyStripeWebhook(payload, signature) {
  try {
    const stripe = require('stripe')(PAYMENT_CONFIG.stripe.secretKey);
    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      PAYMENT_CONFIG.stripe.webhookSecret
    );
    return event;
  } catch (error) {
    throw new Error(`Erreur vérification webhook Stripe: ${error.message}`);
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  // MTN Mobile Money
  initiateMTNPayment,
  checkMTNPaymentStatus,
  
  // Airtel Money
  initiateAirtelPayment,
  
  // Stripe
  createStripePaymentIntent,
  checkStripePaymentStatus,
  verifyStripeWebhook
};

