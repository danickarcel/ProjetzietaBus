import React, { useState } from 'react';
import { FaArrowLeft, FaCheck, FaTicketAlt, FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';

function Notifications({ onBack }) {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'reservation', // reservation, payment, alert, info
      title: 'Réservation confirmée',
      message: 'Votre réservation ZT20240115001 a été confirmée',
      time: '2024-01-10T14:30:00',
      read: false,
      data: { reference: 'ZT20240115001' }
    },
    {
      id: 2,
      type: 'payment',
      title: 'Paiement réussi',
      message: 'Votre paiement de 15.000 FCFA a été accepté',
      time: '2024-01-10T14:25:00', 
      read: true,
      data: { amount: '15.000 FCFA' }
    },
    {
      id: 3,
      type: 'alert',
      title: 'Trajet modifié',
      message: 'Votre trajet de 08:00 a été décalé à 08:30',
      time: '2024-01-09T10:15:00',
      read: false,
      data: { oldTime: '08:00', newTime: '08:30' }
    }
  ]);

  const getNotificationIcon = (type) => {
    switch(type) {
      case 'reservation': return <FaTicketAlt className="notification-icon reservation" />;
      case 'payment': return <FaCheck className="notification-icon payment" />;
      case 'alert': return <FaExclamationTriangle className="notification-icon alert" />;
      default: return <FaInfoCircle className="notification-icon info" />;
    }
  };

  const markAsRead = (id) => {
    setNotifications(prev =>
      prev.map(notif => notif.id === id ? {...notif, read: true} : notif)
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(notif => ({...notif, read: true})));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="notifications-page">
      <header className="page-header">
        <button onClick={onBack} className="back-button">
          <FaArrowLeft />
          Retour
        </button>
        <h2>Notifications</h2>
        {unreadCount > 0 && (
          <button onClick={markAllAsRead} className="mark-all-read">
            Tout marquer comme lu
          </button>
        )}
      </header>

      <div className="notifications-list">
        {notifications.length > 0 ? (
          notifications.map(notification => (
            <div 
              key={notification.id} 
              className={`notification-item ${notification.read ? 'read' : 'unread'}`}
              onClick={() => markAsRead(notification.id)}
            >
              <div className="notification-icon-container">
                {getNotificationIcon(notification.type)}
              </div>
              
              <div className="notification-content">
                <div className="notification-header">
                  <h4 className="notification-title">{notification.title}</h4>
                  <span className="notification-time">
                    {new Date(notification.time).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                <p className="notification-message">{notification.message}</p>
              </div>

              {!notification.read && (
                <div className="unread-dot"></div>
              )}
            </div>
          ))
        ) : (
          <div className="no-notifications">
            <h3>Aucune notification</h3>
            <p>Vous n'avez pas de nouvelles notifications</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Notifications;