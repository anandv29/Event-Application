import axios from 'axios';

const api = axios.create({
  // Relative URL — goes through Vite's dev proxy to Django.
  // This avoids cross-origin cookie issues with SameSite=Lax.
  // In production, set VITE_API_BASE_URL to your actual API domain.
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Response Interceptor: Silent Token Refresh ───────────────────────────────
// Skip refresh for auth endpoints — they don't need cookie-based retry logic.
const SKIP_REFRESH = ['/auth/me/', '/auth/token/refresh/', '/auth/login/', '/auth/register/'];

api.interceptors.response.use(
  (response) => response,  // success — pass straight through
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest.url || '';

    // Don't retry auth endpoints (avoids infinite loop on /auth/me/ 401)
    const shouldSkip = SKIP_REFRESH.some((path) => url.includes(path));

    if (error.response?.status === 401 && !originalRequest._retry && !shouldSkip) {
      originalRequest._retry = true;
      try {
        await api.post('/auth/token/refresh/');
        return api(originalRequest);
      } catch {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
