import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Attach token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('rk_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Refresh token on 401
api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('rk_refresh');
      if (refresh) {
        try {
          const res = await axios.post('/api/auth/refresh', { refreshToken: refresh });
          localStorage.setItem('rk_token', res.data.token);
          localStorage.setItem('rk_refresh', res.data.refreshToken);
          original.headers.Authorization = `Bearer ${res.data.token}`;
          return api(original);
        } catch {
          localStorage.removeItem('rk_token');
          localStorage.removeItem('rk_refresh');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
