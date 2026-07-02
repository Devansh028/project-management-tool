import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { toast } from 'react-toastify';
import { Spinner } from 'components/ui/Spinner';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  }, [navigate]);

  // Validate session on mount
  useEffect(() => {
    const initializeAuth = () => {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      
      if (storedUser && token) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (e) {
          console.error("Failed to parse user from local storage");
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };

    initializeAuth();

    // Listen for unauthorized events from Axios interceptor
    const handleUnauthorized = () => {
      logout();
      toast.error("Session expired. Please log in again.");
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/login", { email, password });
    const loggedInUser = res.data.admin || res.data.user;
    
    if (loggedInUser && res.data.status === "success") {
      setUser(loggedInUser);
      localStorage.setItem('user', JSON.stringify(loggedInUser));
      localStorage.setItem('token', res.data.token);
      return loggedInUser;
    }
    throw new Error(res.data.message || "Invalid credentials");
  }, []);

  const register = useCallback(async (name, email, password) => {
    const res = await api.post("/register", { name, email, password });
    if (res.data.status !== "success") {
      throw new Error(res.data.message || "Registration failed");
    }
    return res.data;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }, []);


  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-background">
        <Spinner size={48} className="text-primary" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
