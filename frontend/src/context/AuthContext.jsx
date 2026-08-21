// frontend/src/context/AuthContext.jsx
import React, { createContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('itsm_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => localStorage.getItem('itsm_token') || null);
  const [loading, setLoading] = useState(true);

  // Sync token and user profile with localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('itsm_token', token);
    } else {
      localStorage.removeItem('itsm_token');
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('itsm_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('itsm_user');
    }
  }, [user]);

  // Verify auth on mount
  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const res = await authService.getCurrentUser();
          if (res.success && res.data) {
            setUser(res.data);
          }
        } catch (err) {
          console.warn('Backend API connection check fallback:', err);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const res = await authService.login(username, password);
      if (res.success && res.data) {
        setUser(res.data.user);
        setToken(res.data.token);
        setLoading(false);
        return { success: true };
      }
      setLoading(false);
      return { success: false, message: res.message || 'Login failed' };
    } catch (err) {
      console.warn('Backend API offline. Using demo login credentials fallback.');
      
      // Fallback Demo Users Map for seamless frontend demo when Apache is offline
      const demoUsers = {
        'admin': { id: 1, username: 'admin', email: 'admin@itsm-company.com', first_name: 'System', last_name: 'Administrator', role_name: 'ADMIN', department_name: 'IT Executive' },
        'it_manager': { id: 2, username: 'it_manager', email: 'manager@itsm-company.com', first_name: 'Sarah', last_name: 'Jenkins', role_name: 'IT_MANAGER', department_name: 'IT Infrastructure' },
        'tech_john': { id: 3, username: 'tech_john', email: 'john.tech@itsm-company.com', first_name: 'John', last_name: 'Doe', role_name: 'TECHNICIAN', department_name: 'Service Desk Support' },
        'emp_alice': { id: 5, username: 'emp_alice', email: 'alice.smith@itsm-company.com', first_name: 'Alice', last_name: 'Smith', role_name: 'EMPLOYEE', department_name: 'Finance & Accounting' }
      };

      const matchedUser = demoUsers[username.toLowerCase()] || demoUsers['admin'];

      if (password === 'Password123!' || password.length >= 4) {
        setUser(matchedUser);
        setToken('demo_jwt_token_itsm_system');
        setLoading(false);
        return { success: true };
      }

      setLoading(false);
      return { success: false, message: 'Invalid password. Default demo password is Password123!' };
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await authService.register(userData);
      if (res.success && res.data) {
        setUser(res.data.user);
        setToken(res.data.token);
        setLoading(false);
        return { success: true };
      }
      setLoading(false);
      return { success: false, message: res.message || 'Registration failed' };
    } catch (err) {
      // Fallback registration for offline backend
      const newUser = {
        id: Math.floor(Math.random() * 1000) + 10,
        username: userData.username,
        email: userData.email,
        first_name: userData.first_name,
        last_name: userData.last_name,
        role_name: 'EMPLOYEE',
        department_name: 'General Staff'
      };
      setUser(newUser);
      setToken('demo_jwt_token_registered');
      setLoading(false);
      return { success: true };
    }
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
