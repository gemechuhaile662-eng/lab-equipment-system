import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:4000/api',
});

// Attach token to every request
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token');
  if (token) {
    cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

// Handle errors safely
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login');
    
    // ONLY log out if the backend explicitly says the token is invalid AND it's not a login attempt
    if (error.response?.status === 401 && !isLoginRequest) {
      console.error("🚨 API Error 401: Token invalid or backend crashed.");
      // Temporarily commented out so you don't get kicked out while debugging:
      // localStorage.removeItem('token');
      // localStorage.removeItem('user');
      // window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default api;