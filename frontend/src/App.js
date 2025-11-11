import React, { useState } from 'react';
import './App.css';
import Home from './pages/Home';
import SearchResults from './pages/SearchResults.js';
import Admin from './pages/Admin.js';
import History from './pages/History.js';
import Profile from './pages/Profile.js';
import Notifications from './pages/Notifications.js';
import TripDetails from './pages/TripDetails.js';
import Reservation from './pages/Reservations.js';
import Payment from './pages/Payement.js';
import AdminLogin from './pages/AdminLogin.js';
import CompanyRegister from './pages/CompanyRegister.js';
import CompanyConfirm from './pages/CompanyConfirm.js';
import AdminDashboard from './pages/AdminDashboard.js';
import Ticket from './pages/Ticket.js';
import ManageTrip from './pages/ManageTrip.js';
import Login from './pages/Login.js';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [searchCriteria, setSearchCriteria] = useState({});
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [reservationData, setReservationData] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);

  const handleSearch = (criteria) => {
    setSearchCriteria(criteria);
    setCurrentPage('search');
  };


  // Permet de naviguer avec ou sans données (ex: page, data)
  const handleNavigation = (page, data) => {
    setCurrentPage(page);
    if (page === 'trip-details' && data) {
      setSelectedTrip(data);
    }
    // On peut ajouter d'autres cas pour d'autres pages si besoin
  };

  const handleSelectTrip = (trip) => {
    setSelectedTrip(trip);
    setCurrentPage('trip-details');
  };

  const handleReservation = (reservationData) => {
    setReservationData(reservationData);
    setCurrentPage('reservation');
  };

  const handleReservationConfirm = (reservationComplete) => {
    console.log('Réservation confirmée:', reservationComplete);
    setReservationData(reservationComplete);
    setCurrentPage('payment');
  };

  const handlePaymentSuccess = (paymentResult) => {
    console.log('Paiement réussi:', paymentResult);
    
    // Ajouter une notification
    setNotificationCount(prev => prev + 1);
    
    // Naviguer vers la page Ticket avec les données
    setReservationData({ ...reservationData, paymentResult });
    setCurrentPage('ticket');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home onSearch={handleSearch} onNavigate={handleNavigation} notificationCount={notificationCount} />;
      case 'search':
        return <SearchResults 
                 criteria={searchCriteria} 
                 onBack={() => setCurrentPage('home')}
                 onSelectTrip={handleSelectTrip}
               />;
      case 'trip-details':
        return <TripDetails 
                 trip={selectedTrip}
                 onBack={() => setCurrentPage('search')}
                 onReserve={handleReservation}
               />;
      case 'reservation':
        return <Reservation 
                 reservationData={reservationData}
                 onBack={() => setCurrentPage('trip-details')}
                 onConfirm={handleReservationConfirm}
               />;
      case 'payment':
        return <Payment 
                 reservationData={reservationData}
                 onBack={() => setCurrentPage('reservation')}
                 onPaymentSuccess={handlePaymentSuccess}
               />;
      case 'admin-login':
        return <AdminLogin 
                 onBack={() => setCurrentPage('home')}
                 onLogin={() => setCurrentPage('admin-dashboard')}
                 onRegister={() => setCurrentPage('company-register')}
               />;
      case 'admin-dashboard':
        return <AdminDashboard 
                 onBack={() => setCurrentPage('admin-login')}
                 onAddTrip={() => setCurrentPage('add-trip')}
               />;
      case 'company-register':
        return <CompanyRegister 
                 onBack={() => setCurrentPage('admin-login')}
                 onConfirm={() => setCurrentPage('company-confirm')}
               />;
      case 'company-confirm':
        return <CompanyConfirm 
                 onBack={() => setCurrentPage('company-register')}
                 onConfirm={() => setCurrentPage('admin-login')}
               />;
      case 'admin':
        return <Admin onBack={() => setCurrentPage('home')} />;
      case 'history':
        return <History onBack={() => setCurrentPage('home')} />;
      case 'profile':
        return <Profile onBack={() => setCurrentPage('home')} />;
      case 'notifications':
        return <Notifications onBack={() => setCurrentPage('home')} />;
      case 'ticket':
        return <Ticket 
                 onBack={() => setCurrentPage('home')}
                 reservationData={reservationData}
               />;
      case 'add-trip':
        return <ManageTrip 
                 onBack={() => setCurrentPage('admin-dashboard')}
               />;
      case 'login':
        return <Login 
                 onBack={() => setCurrentPage('home')}
                 onLogin={(user) => {
                   setCurrentPage('home');
                   // Recharger la page pour mettre à jour l'état
                   window.location.reload();
                 }}
               />;
      default:
        return <Home onSearch={handleSearch} onNavigate={handleNavigation} notificationCount={notificationCount} />;
    }
  };

  return (
    <div className="app">
      {renderPage()}
    </div>
  );
}

export default App;