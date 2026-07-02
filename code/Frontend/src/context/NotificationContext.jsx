import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'react-toastify';
import api from '../api/axios';
import socketService, { connectSocket } from '../services/socket';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState(() => {
    const stored = localStorage.getItem('notifications');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        return [];
      }
    }
    return [
      {
        id: uuidv4(),
        _id: uuidv4(),
        type: 'project',
        title: 'Welcome to ProjectFlow Enterprise',
        description: 'Get started by creating your first project or exploring analytics.',
        message: 'Get started by creating your first project or exploring analytics.',
        time: new Date().toISOString(),
        read: false,
        isRead: false,
        action: '/addproject',
        avatar: '👋'
      }
    ];
  });

  // Normalize notification item
  const normalizeNotif = (n) => ({
    ...n,
    id: n._id || n.id || uuidv4(),
    _id: n._id || n.id || uuidv4(),
    title: n.title || 'Notification',
    description: n.description || n.message || '',
    message: n.message || n.description || '',
    read: n.read !== undefined ? n.read : !!n.isRead,
    isRead: n.isRead !== undefined ? n.isRead : !!n.read,
    time: n.time || n.createdAt || new Date().toISOString(),
    action: n.action || n.link || '',
    avatar: n.avatar || '🔔'
  });

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) return;

    try {
      const user = JSON.parse(userStr);
      const res = await api.get('/notifications');
      if (res.data && res.data.notifications) {
        const normalized = res.data.notifications.map(normalizeNotif);
        setNotifications(normalized);
        localStorage.setItem('notifications', JSON.stringify(normalized));
      }
    } catch (err) {
      console.warn("Could not fetch backend notifications, using local storage:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    localStorage.setItem('notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Socket listener for real-time notifications
  useEffect(() => {
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!userStr || !token) return;

    let userId;
    try {
      const user = JSON.parse(userStr);
      userId = user._id || user.id;
    } catch (e) {
      return;
    }
    if (!userId) return;

    connectSocket(userId);

    const handleNewNotification = (data) => {
      const normalized = normalizeNotif(data);
      setNotifications(prev => {
        if (prev.some(n => n.id === normalized.id)) return prev;
        return [normalized, ...prev];
      });
      toast.info(normalized.title, { icon: normalized.avatar || '🔔' });
    };

    const handleConnect = () => {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          socketService.emit('register_user', user._id || user.id);
        } catch (e) {}
      }
    };

    socketService.on('new_notification', handleNewNotification);
    socketService.on('connect', handleConnect);

    return () => {
      socketService.off('new_notification', handleNewNotification);
      socketService.off('connect', handleConnect);
    };
  }, []);

  const addNotification = async (notification) => {
    const normalized = normalizeNotif({
      id: uuidv4(),
      _id: uuidv4(),
      time: new Date().toISOString(),
      read: false,
      isRead: false,
      ...notification
    });

    setNotifications(prev => [normalized, ...prev]);
    toast(normalized.title, { icon: normalized.avatar || '🔔' });

    // Optionally save to backend if user is logged in
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        await api.post('/notifications', {
          recipientId: user._id || user.id,
          title: normalized.title,
          message: normalized.message || normalized.description,
          type: normalized.type || 'system',
          link: normalized.action || normalized.link
        });
      }
    } catch (e) {}
  };

  const markAsRead = async (id) => {
    setNotifications(prev => 
      prev.map(notif => (notif.id === id || notif._id === id) ? { ...notif, read: true, isRead: true } : notif)
    );
    try {
      await api.put(`/notifications/${id}/read`);
    } catch (e) {}
  };

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(notif => ({ ...notif, read: true, isRead: true })));
    try {
      await api.put('/notifications/read-all');
    } catch (e) {}
  };

  const deleteNotification = async (id) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id && notif._id !== id));
    try {
      await api.delete(`/notifications/${id}`);
    } catch (e) {}
  };

  const clearAll = () => {
    setNotifications([]);
    localStorage.removeItem('notifications');
  };

  const unreadCount = notifications.filter(n => !n.read && !n.isRead).length;

  return (
    <NotificationContext.Provider value={{ 
      notifications, 
      addNotification, 
      markAsRead, 
      markAllAsRead, 
      deleteNotification, 
      clearAll, 
      unreadCount,
      fetchNotifications
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
