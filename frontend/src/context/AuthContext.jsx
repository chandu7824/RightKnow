import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('rk_token');
    if (token) {
      api.get('/auth/me')
        .then(res => setUser(res.data))
        .catch(() => localStorage.removeItem('rk_token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('rk_token', res.data.token);
    localStorage.setItem('rk_refresh', res.data.refreshToken);
    setUser(res.data.user);
    return res.data;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    localStorage.setItem('rk_token', res.data.token);
    localStorage.setItem('rk_refresh', res.data.refreshToken);
    setUser(res.data.user);
    return res.data;
  };

  const registerLegalAid = async (formData) => {
    const res = await api.post('/auth/register-legalaid', formData);
    localStorage.setItem('rk_token', res.data.token);
    localStorage.setItem('rk_refresh', res.data.refreshToken);
    setUser(res.data.user);
    return res.data;
  };

  const sendVerificationCode = async (email) => {
    const res = await api.post('/auth/send-verification', { email });
    return res.data;
  };

  const resendVerificationCode = async (email) => {
    const res = await api.post('/auth/resend-verification', { email });
    return res.data;
  };

  const verifyEmailCode = async (email, code) => {
    const res = await api.post('/auth/verify-email', { email, code });
    return res.data;
  };

  const sendResetCode = async (email) => {
    const res = await api.post('/auth/forgot-password/send-code', { email });
    return res.data;
  };

  const resendResetCode = async (email) => {
    const res = await api.post('/auth/forgot-password/resend-code', { email });
    return res.data;
  };

  const verifyResetCode = async (email, code) => {
    const res = await api.post('/auth/forgot-password/verify-code', { email, code });
    return res.data;
  };

  const resetPassword = async (email, code, password, confirmPassword) => {
    const res = await api.post('/auth/forgot-password/reset', { email, code, password, confirmPassword });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('rk_token');
    localStorage.removeItem('rk_refresh');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user, loading,
      login, register, registerLegalAid, logout,
      sendVerificationCode, resendVerificationCode, verifyEmailCode,
      sendResetCode, resendResetCode, verifyResetCode, resetPassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
