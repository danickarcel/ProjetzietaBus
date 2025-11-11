const API_BASE_URL = 'http://localhost:5000/api';

// Service générique pour les appels API
async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(localStorage.getItem('authToken')
        ? { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
        : {}),
      ...options.headers,
    },
    ...options,
  };

  if (config.body) {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Erreur API');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Services Trajets
export const tripService = {
  getPopularTrips: () => apiCall('/popular-trips'),
  searchTrips: (searchParams) => apiCall('/search', { 
    method: 'POST', 
    body: searchParams 
  }),
  getTripDetails: (id) => apiCall(`/trips/${id}`),
  createTrip: (tripData) => apiCall('/trips', { 
    method: 'POST', 
    body: tripData 
  }),
  updateTrip: (id, tripData) => apiCall(`/trips/${id}`, { 
    method: 'PUT', 
    body: tripData 
  }),
  deleteTrip: (id) => apiCall(`/trips/${id}`, { method: 'DELETE' }),
};

// Services Réservations
export const reservationService = {
  createReservation: (reservationData) => apiCall('/reservations', {
    method: 'POST',
    body: reservationData
  }),
  getUserReservations: () => apiCall('/reservations/user'),
  getReservation: (id) => apiCall(`/reservations/${id}`),
  cancelReservation: (id) => apiCall(`/reservations/${id}/cancel`, {
    method: 'PUT'
  }),
  getAllReservations: () => apiCall('/admin/reservations'),
};

// Services Paiements
export const paymentService = {
  initiatePayment: (paymentData) => apiCall('/payments/initiate', {
    method: 'POST',
    body: paymentData
  }),
  confirmPayment: (paymentId) => apiCall(`/payments/${paymentId}/confirm`, {
    method: 'POST'
  }),
};

// Services Utilisateurs
export const userService = {
  getProfile: () => apiCall('/profile'),
  updateProfile: (profileData) => apiCall('/profile', {
    method: 'PUT',
    body: profileData
  }),
  getUserStats: () => apiCall('/profile/stats'),
};

// Services Notifications
export const notificationService = {
  getNotifications: () => apiCall('/notifications'),
  markAsRead: (id) => apiCall(`/notifications/${id}/read`, {
    method: 'PUT'
  }),
};

// Services Admin
export const adminService = {
  // Véhicules
  getVehicles: () => apiCall('/admin/vehicles'),
  addVehicle: (vehicleData) => apiCall('/admin/vehicles', {
    method: 'POST',
    body: vehicleData
  }),
  updateVehicle: (id, vehicleData) => apiCall(`/admin/vehicles/${id}`, {
    method: 'PUT',
    body: vehicleData
  }),
  deleteVehicle: (id) => apiCall(`/admin/vehicles/${id}`, {
    method: 'DELETE'
  }),

  // Chauffeurs
  getDrivers: () => apiCall('/admin/drivers'),
  addDriver: (driverData) => apiCall('/admin/drivers', {
    method: 'POST',
    body: driverData
  }),
  updateDriver: (id, driverData) => apiCall(`/admin/drivers/${id}`, {
    method: 'PUT',
    body: driverData
  }),

  // Statistiques
  getDashboardStats: () => apiCall('/admin/stats/dashboard'),
  getDailyStats: () => apiCall('/admin/stats/daily'),

  // Rapports
  generateReport: (reportParams) => apiCall('/admin/reports/generate', {
    method: 'POST',
    body: reportParams
  }),
  getReportHistory: () => apiCall('/admin/reports/history'),
};

// Services Authentification
export const authService = {
  login: (credentials) => apiCall('/auth/login', {
    method: 'POST',
    body: credentials
  }),
  register: (userData) => apiCall('/auth/register', {
    method: 'POST',
    body: userData
  }),
  logout: () => apiCall('/auth/logout'),
};